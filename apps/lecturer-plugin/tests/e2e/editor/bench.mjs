import { retained } from './retention.mjs';
import { power, restore, previousBuild } from './comparison.mjs';
import { withHost } from '../runtime.mjs';
import { instrumentPerformance, summarizePhase } from '../performance-probe.mjs';
import { lecturerFrame } from '../host.mjs';
import { setTimeout as wait } from 'node:timers/promises';
import fs from 'node:fs';
import assert from 'node:assert/strict';

const ids = JSON.parse(fs.readFileSync('ids.json'));
const modes = process.argv.slice(2);

const epoch = () => performance.timeOrigin + performance.now();
const stats = async (s) =>
  Object.fromEntries(
    (await s.send('Performance.getMetrics')).metrics.map(({ name, value }) => [name, value])
  );
const out = process.env.OUT || 'samples';
for (const [run, mode] of modes.entries()) {
  assert.ok(['off', 'on', 'baseline', 'probe', 'baseline-probe'].includes(mode));
  const on = mode !== 'off',
    probe = mode.endsWith('probe');
  if (!probe && !process.env.EXPLORATORY) {
    assert.equal(power()[0], '1');
    assert.notEqual(power()[1], 'unknown');
  }
  let start = 0,
    net = 0;
  const record = {
    mode,
    run,
    exploratory: !!process.env.EXPLORATORY,
    start: new Date(),
    power: [power()],
    rows: [],
  };
  const save = () => fs.writeFileSync(out + '-' + run + '-' + mode + '.json', JSON.stringify(record));
  const name = out + '-' + run + '-' + mode;
  console.log(new Date(), name);
  await withHost(
    async (c) => {
      const { page: p, app } = c;
      await app.context().route('http://127.0.0.1:12316/**', (r) => {
        net++;
        return r.abort();
      });
      await app.evaluate(({ BrowserWindow }) => {
        for (const w of BrowserWindow.getAllWindows()) {
          w.setSize(1400, 900);
          w.show();
        }
      });
      const graph = ids.Homebase.hash.split('?')[1];
      const go = async (id) =>
        p.evaluate((hash) => (location.hash = hash), '#/page/' + id.page + '?' + graph);
      const visible = async (id) =>
        p.waitForSelector('#block-content-' + id.first + ' .block-title-wrap', { timeout: 35000 });
      await p.waitForSelector('#root', { state: 'visible' });
      await p
        .locator(
          '.ls-block[blockid]:visible, .journals:visible, .journal-item:visible, .ls-page-title:visible'
        )
        .first()
        .waitFor({ state: 'visible', timeout: 15000 })
        .catch(() => {
          record.noStartup = true;
        });
      record.restore = epoch() - start;
      console.log('initial view', record.restore);
      const f = on ? await lecturerFrame(p) : null;
      if (f) await f.evaluate(() => window.logseq.hideMainUI());
      await wait(500);
      if (!p.url().includes(ids.Homebase.page)) await go(ids.Homebase);
      await visible(ids.Homebase);
      await wait(16000);
      const hasPlugin = () => p.frames().some((f) => f.url().includes('logseq-lecturer_index.html'));
      assert.equal(hasPlugin(), on);
      record.host = await app.evaluate(({ app }) => [
        app.getVersion(),
        process.versions.chrome,
        app.getPath('home'),
      ]);
      assert.equal(record.host[2], c.config.homeDir);
      if (f) {
        record.plugin = await f.evaluate(() => {
          let { inlineControls, enableStyles, nativeAuthoring, outlineMode } = window.logseq.settings;
          return [
            window.__logseqLecturerBuild.fingerprint,
            inlineControls,
            enableStyles,
            nativeAuthoring,
            outlineMode,
          ];
        });
        assert.deepEqual(record.plugin, [c.config.inputFingerprint, true, true, true, 'auto']);
      }
      const session = await app.context().newCDPSession(p);
      await session.send('Performance.enable');
      record.screen = await p.evaluate(() => {
        window.bench = { frames: [], long: [], keys: [], events: [], hidden: 0 };
        const b = window.bench;
        let t = performance.now();
        function tick() {
          let now = performance.now();
          b.frames.push([now, now - t]);
          t = now;
          requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
        document.addEventListener('visibilitychange', () => b.hidden++);
        new PerformanceObserver((l) =>
          l.getEntries().forEach((e) => b.long.push([e.startTime, e.duration]))
        ).observe({ type: 'longtask' });
        new PerformanceObserver((l) =>
          l
            .getEntries()
            .filter((e) => e.name === 'keydown')
            .forEach((e) => b.events.push([e.startTime, e.duration]))
        ).observe({ type: 'event', durationThreshold: 16 });
        document.addEventListener(
          'keydown',
          (e) => {
            const x = { key: e.key, t: e.timeStamp, dispatch: performance.now() - e.timeStamp };
            b.keys.push(x);
            requestAnimationFrame(() => {
              x.first = performance.now() - e.timeStamp;
              requestAnimationFrame(() => (x.second = performance.now() - e.timeStamp));
            });
          },
          true
        );
        return [innerWidth, innerHeight, document.visibilityState];
      });
      console.log('ready', record.host[0], record.screen, record.plugin);
      async function phase(page, what, doIt) {
        const before = await stats(session),
          n = net;
        const from = await p.evaluate(() => performance.now());
        const extra = await doIt();
        const obs = await p.evaluate((from) => {
          let b = window.bench;
          return {
            ms: performance.now() - from,
            hidden: b.hidden,
            frames: b.frames.filter((x) => x[0] >= from).map((x) => x[1]),
            long: b.long.filter((x) => x[0] >= from).map((x) => x[1]),
            keys: b.keys
              .filter((x) => x.t >= from)
              .map((k) => ({ ...k, event: b.events.find((x) => Math.abs(k.t - x[0]) < 0.2)?.[1] })),
            events: b.events.filter((x) => x[0] >= from).map((x) => x[1]),
            controls: document.querySelectorAll('.ll-outline-controls').length,
            blocks: document.querySelectorAll('.ls-block[blockid]').length,
            origin: performance.timeOrigin + from,
          };
        }, from);
        const after = await stats(session);
        const row = { page, what, ...obs, ...extra, net: net - n };
        if (probe) {
          const records = await f.evaluate(() => __lecturerPerf.records);
          row.ops = summarizePhase(records, row.origin, row.origin + row.ms);
        }
        for (const metric of [
          'TaskDuration',
          'ScriptDuration',
          'RecalcStyleDuration',
          'LayoutDuration',
          'LayoutCount',
          'RecalcStyleCount',
        ])
          row[metric] = (after[metric] - before[metric]) * (metric.endsWith('Duration') ? 1000 : 1);
        record.rows.push(row);
        record.power.push(power());
        save();
        console.log(
          page,
          what,
          Math.round(row.ms),
          Math.round(row.TaskDuration),
          row.frames.length,
          Math.round(Math.max(...row.frames)),
          row.controls,
          row.blocks,
          row.net,
          JSON.stringify(extra)
        );
        assert.ok(!row.hidden && row.frames.length > 0);
      }
      await phase('Homebase', 'idle', () => wait(4000));
      const names = Object.keys(ids).slice(1);
      if (process.env.ONLY) names.splice(0, names.length, ...process.env.ONLY.split(','));

      for (const page of Math.floor(run / 3) % 2 ? names.reverse() : names) {
        const id = ids[page];
        const focus = async () => {
          const target = p.locator('#block-content-' + id.edit + ' .block-title-wrap').first();
          await target.click({ timeout: 15000 });
          await p.waitForFunction((uuid) => document.activeElement.id === 'edit-block-' + uuid, id.edit);
          await p.keyboard.press('End');
          await p.waitForFunction(
            () => document.activeElement.selectionStart === document.activeElement.value?.length
          );
          await wait(150);
          return target;
        };
        const open = async () => {
          const mark = await p.evaluate(
            ({ hash, first }) =>
              new Promise((resolve, reject) => {
                const start = performance.now();
                location.hash = hash;
                function check() {
                  if (document.querySelector('#block-content-' + first + ' .block-title-wrap'))
                    return requestAnimationFrame(() => resolve(performance.now() - start));
                  if (performance.now() - start > 12000) return reject(Error('open timeout'));
                  requestAnimationFrame(check);
                }
                requestAnimationFrame(check);
              }),
            { hash: '#/page/' + id.page + '?' + graph, first: id.first }
          );
          let controlsAt = null,
            allVisibleAt = null;
          if (id.slides && on) {
            const now = epoch();
            await p.waitForSelector('#ls-block-' + id.first + ' > .ll-outline-controls .ll-mode-button', {
              timeout: 65000,
            });
            controlsAt = mark + epoch() - now;
            if (id.slideIds?.length) {
              await p.waitForFunction(
                (uuids) => {
                  const visible = uuids
                    .map((uuid) => document.getElementById('ls-block-' + uuid))
                    .filter((host) => {
                      const rect = host?.getBoundingClientRect();
                      return rect && rect.bottom > 0 && rect.top < innerHeight && rect.width > 0;
                    });
                  return (
                    visible.length > 0 &&
                    visible.every((host) =>
                      host.querySelector(':scope > .ll-outline-controls .ll-mode-button')
                    )
                  );
                },
                id.slideIds,
                { timeout: 65000 }
              );
              allVisibleAt = mark + epoch() - now;
            }
          }
          await wait(Math.max(200, 2200 - (controlsAt || mark)));
          return { open: mark, controlsAt, allVisibleAt };
        };
        await phase(page, 'open', open);
        if (id.slides && on) assert.ok(record.rows.at(-1).controls > 0);
        else assert.equal(record.rows.at(-1).controls, 0);
        await phase(page, 'scroll', async () => {
          const info = await p.evaluate(async (first) => {
            let el = document.querySelector('#ls-block-' + first);
            while (
              el &&
              !(
                el.scrollHeight > el.clientHeight + 100 &&
                ['auto', 'scroll'].includes(getComputedStyle(el).overflowY)
              )
            )
              el = el.parentElement;
            if (!el) throw Error('missing scroll container');
            let max = 0;
            for (let i = 1; i <= 24; i++) {
              el.scrollTop = (el.scrollHeight - el.clientHeight) * (1 - Math.abs(12 - i) / 12);
              max = Math.max(max, el.scrollTop);
              await new Promise((r) => setTimeout(r, 55));
            }
            return { max, top: el.scrollTop };
          }, id.first);
          await wait(550);
          assert.ok(info.max > 100);
          return info;
        });
        await phase(page, 'edit', async () => {
          const target = await focus();
          await p.keyboard.type(' abcdefghijklmnopqrstuvwx', { delay: 50 });
          const value = await p.evaluate(
            () => document.activeElement.value ?? document.activeElement.innerText
          );
          assert.ok(value.includes('abcdefghijklmnopqrstuvwx'), value);
          await p.keyboard.press('Escape');
          await wait(1700);
          assert.ok((await target.innerText({ timeout: 3000 })).includes('abcdefghijklmnopqrstuvwx'));
          return { verified: true };
        });
        await phase(page, 'structure', async () => {
          await focus();
          let states = [];
          const level = await p.evaluate(
            () => +document.activeElement.closest('.ls-block').getAttribute('level')
          );
          await p.evaluate(
            ({ level, edit }) => {
              const b = window.bench;
              b.actions = [];
              document.addEventListener(
                'keydown',
                (e) => {
                  if (!['Tab', 'Enter'].includes(e.key)) return;
                  const active = () => document.activeElement.closest('.ls-block');
                  const lvl = Number(active()?.getAttribute('level'));
                  const action = { key: e.key, shift: e.shiftKey, lvl };
                  b.actions.push(action);
                  const check = () => {
                    const el = active();
                    if (
                      el &&
                      document.activeElement.tagName === 'TEXTAREA' &&
                      (e.key === 'Enter'
                        ? el.getAttribute('blockid') !== edit
                        : el.getAttribute('blockid') !== edit &&
                          +el.getAttribute('level') === level + (e.shiftKey ? 0 : 1))
                    ) {
                      action.dom = performance.now() - e.timeStamp;
                      requestAnimationFrame(() => (action.frame = performance.now() - e.timeStamp));
                    } else if (performance.now() - e.timeStamp < 6000) requestAnimationFrame(check);
                  };
                  requestAnimationFrame(check);
                },
                { capture: true, signal: (window.actionListener = new AbortController()).signal }
              );
            },
            { level, edit: id.edit }
          );
          for (const key of ['Enter', 'Tab', 'Shift+Tab', 'Tab', 'Shift+Tab']) {
            const t = epoch();
            await p.keyboard.press(key);

            const timeout = await p
              .waitForFunction((n) => window.bench.actions[n]?.frame != null, states.length, {
                timeout: 6800,
              })
              .then(
                () => false,
                () => true
              );
            if (key === 'Enter' && !timeout) {
              await wait(400);
              await p.keyboard.type('test', { delay: 55 });
            }
            await wait(page === 'Course' ? 850 : 500);
            const s = await p.evaluate(() => {
              const e = document.activeElement,
                b = e.closest('.ls-block');
              return [e.tagName, b?.getAttribute('blockid'), b?.getAttribute('level'), e.value?.slice(-10)];
            });
            states.push([key, Math.round(epoch() - t), ...s]);
            if (timeout) {
              console.log('unconfirmed', page, states);
              break;
            }
          }
          await p.keyboard.press('Escape');
          await wait(2200);
          const actions = await p.evaluate(() => {
            window.actionListener.abort();
            return window.bench.actions;
          });
          const verified = retained(states, actions, level, id.edit);
          return { states, actions, verified };
        });

        if (process.env.IDLE) await phase(page, 'idle', () => wait(3000));
        if (process.env.REOPEN) {
          await go(ids.Homebase);
          await visible(ids.Homebase);
          await wait(1050);
          await phase(page, 'reopen', open);
        }
      }
      assert.equal(hasPlugin(), on);
      if (probe) {
        let records = await f.evaluate(() => __lecturerPerf.records);
        for (let row of record.rows) row.ops = summarizePhase(records, row.origin, row.origin + row.ms);
        record.proof = c.config.instrumentation;
        record.sizes = records
          .filter((x) => x.rows !== undefined)
          .map(({ kind, rows, start }) => ({ kind, rows, start }));
        record.changes = records.filter((x) => x.scope);
        record.counts = records.filter((x) => x.inventory).map((x) => x.inventory);
      }
      save();
      if (probe && mode === 'probe') {
        for (const row of record.rows.filter(
          (r) =>
            !ids[r.page].slides && ['edit', 'structure', 'idle'].includes(r.what) && r.page !== 'Homebase'
        )) {
          for (const kind of [
            'LogseqGateway.allProperties',
            'LogseqGateway.parentEdges',
            'LogseqGateway.taggedNodes',
            'compileCss',
          ])
            assert.equal(row.ops[kind]?.calls ?? 0, 0, row.page + ' ' + row.what + ' ' + kind);
        }
      }
      record.power.push(power());
      save();
      if (!probe && !process.env.EXPLORATORY)
        assert.ok(record.power.every(([a, v]) => a === '1' && v === record.power[0][1]));
      assert.ok(
        !record.rows.some((r) => r.verified === false),
        'Block identity, level or text changed in ' + name
      );
      record.complete = true;
      save();
    },
    {
      name,
      trace: false,
      plugin: on,
      beforePrepare: restore,
      instrumentBundle: async (config) => {
        if (mode === 'baseline' || mode === 'baseline-probe') previousBuild(config);
        start = epoch();
        if (probe) return instrumentPerformance(config);
      },
    }
  );
}
