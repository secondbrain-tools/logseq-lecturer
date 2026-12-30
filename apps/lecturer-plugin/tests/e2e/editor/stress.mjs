import { chromium } from '@playwright/test';
import { power, restore, previousBuild } from './comparison.mjs';
import { withHost } from '../runtime.mjs';
import { call, lecturerFrame } from '../host.mjs';
import { setTimeout as wait } from 'node:timers/promises';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createInterface } from 'node:readline';
import net from 'node:net';
const navigationOnly = process.env.NAVIGATION_ONLY === '1';
const cold = process.env.COLD_NAVIGATION === '1';
const observationOnly = process.env.OBSERVATION_ONLY === '1';
const settledMoves = process.env.SETTLED_MOVES === '1';
assert.ok(!settledMoves || !observationOnly, 'Settled movement requires the structural workload');
const suffix = (index) => {
  const letter = String.fromCharCode(97 + index);
  return [' ' + letter + 'xyz', 'v' + letter];
};
const completeText = Array.from({ length: 12 }, (_, index) => suffix(index).join('').trim()).join(' ');
const ids = JSON.parse(fs.readFileSync('ids.json'));
const graph = ids.Homebase.hash.split('?')[1];
const tree = (nodes) =>
  nodes.flatMap((b) => [[b.uuid, b.title ?? b.content, b.parent?.id], ...tree(b.children || [])]);
const deck = process.env.DECK || 'Seminar';
const out = process.env.OUT || 'stress';
for (const [run, mode] of process.argv.slice(2).entries()) {
  const on = mode !== 'off',
    auto = mode === 'auto';
  const port = await new Promise((resolve) => {
    let s = net.createServer().listen(0, '127.0.0.1', () => {
      let port = s.address().port;
      s.close(() => resolve(port));
    });
  });
  const name = out + '-' + run + '-' + mode;
  console.log(name, new Date());
  let live = false;
  const rec = {
    mode,
    cold,
    observationOnly,
    settledMoves,
    start: Date.now(),
    power: [power()],
    requests: {},
    pages: [],
  };
  const save = () => fs.writeFileSync(name + '.json', JSON.stringify(rec));
  await withHost(
    async (c) => {
      const { page: p, app, config } = c;
      await app.context().route('http://127.0.0.1:12316/**', (r) => {
        const u = new URL(r.request().url());
        rec.requests[u.pathname] = (rec.requests[u.pathname] || 0) + 1;
        if (!live) return r.abort();
        u.port = String(port);
        return r.continue({ url: u.href });
      });
      await app.evaluate(({ BrowserWindow }) => {
        for (const w of BrowserWindow.getAllWindows()) {
          w.setSize(1400, 900);
          w.show();
        }
      });
      const frame = on ? await lecturerFrame(p) : null;
      if (frame) {
        rec.plugin = await frame.evaluate(() => {
          window.logseq.hideMainUI();
          let { inlineControls, enableStyles, nativeAuthoring } = window.logseq.settings;
          return [window.__logseqLecturerBuild.fingerprint, inlineControls, enableStyles, nativeAuthoring];
        });
        assert.deepEqual(rec.plugin, [config.inputFingerprint, true, true, true]);
      }
      await p.waitForSelector('#root', { state: 'visible' });
      await p
        .locator(
          '.ls-block[blockid]:visible, .journals:visible, .journal-item:visible, .ls-page-title:visible'
        )
        .first()
        .waitFor({ state: 'visible', timeout: 15000 })
        .catch(() => {});
      await wait(1200);
      const api = async (method, ...args) => {
        const resp = await fetch(config.api.url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + config.api.token },
          body: JSON.stringify({ method: 'logseq.' + method, args }),
          signal: AbortSignal.timeout(navigationOnly ? 90000 : 15000),
        });
        if (!resp.ok) throw Error('API ' + method + ' ' + resp.status);
        return resp.json();
      };
      async function startServer() {
        await p.evaluate(() => window.apis.doAction(['server/do', 'start']));
        for (let i = 0; i < 60; i++) {
          if (await api('App.getAppInfo').catch(() => false)) return;
          await wait(400);
        }
        throw Error('server unavailable');
      }
      await startServer();
      const db = await api('App.getCurrentGraph');
      assert.ok(db.path.startsWith(config.homeDir + '/logseq/graphs/'));
      assert.equal(
        p.frames().some((f) => f.url().includes('logseq-lecturer_index.html')),
        on
      );
      const native = (
        await api(
          'DB.datascriptQuery',
          '[:find (pull ?e [*]) :in $ :where [?e :db/ident :logseq.kv/local-graph-uuid]]'
        )
      )[0][0][':kv/value'];
      const getTree = async (page) => tree(await api('Editor.getPageBlocksTree', ids[page].page));
      const go = async (page) => {
        await p.evaluate((hash) => (location.hash = hash), '#/page/' + ids[page].page + '?' + graph);
        await p.waitForSelector('#block-content-' + ids[page].first + ' .block-title-wrap', {
          timeout: 30000,
        });
        if (on && ids[page].slides)
          await p.waitForSelector(
            '#ls-block-' + ids[page].first + ' > .ll-outline-controls .ll-mode-button',
            {
              timeout: 65000,
            }
          );
        await wait(2000);
      };
      await go('Homebase');
      if (navigationOnly) {
        assert.equal(mode, 'off');
        for (const page of ['Notes', 'Seminar', 'Course']) {
          const times = [];
          rec.pages.push({ page, times });
          const start = Date.now();
          const open = go(page);
          while (Date.now() - start < 8500) {
            await wait(250);
            const t = Date.now();
            const check = await api(
              'DB.datascriptQuery',
              '[:find (pull ?e [*]) :in $ :where [?e :db/ident :logseq.kv/local-graph-uuid]]'
            );
            assert.equal(check[0][0][':kv/value'], native);
            times.push([t - start, Date.now() - t]);
            save();
          }
          await open;
          console.log(
            page,
            'slowest simple identity query',
            Math.max(...times.map((k) => k[1])),
            JSON.stringify(times)
          );
        }
        rec.complete = true;
        save();
        return;
      }
      // Separate navigation into a cold Lecture from editing one that is open.
      // Keep the original cold-navigation stress run as a separate condition.
      if (observationOnly && !cold) {
        await go('Notes');
        await go(deck);
      }
      let child, exit, read, browser, preview;
      async function visiblePreview(marker, moved) {
        const sample = await preview.waitForFunction(
          ({ marker, moved, required }) => {
            const frame = document.querySelector('iframe');
            const deck = frame?.contentWindow?.LecturerDeck;
            if (!deck?.isReady?.()) return false;
            const slides = deck.getSlides();
            const target = slides.find((slide) => slide.textContent.includes(marker));
            if (!target) return false;
            if (required && !target.innerText.replace(/\s+/g, ' ').includes(required)) return false;
            const all = slides.map((slide) => slide.textContent).join(' ');
            if (all.split('unannouncedmove').length - 1 !== moved) return false;
            const position = deck.getIndices(target);
            if (!target.classList.contains('present')) return false;
            if (
              !target.innerText.includes(marker) ||
              (moved && !target.innerText.includes('unannouncedmove'))
            )
              return false;
            return { slide: position.h, moved, at: Date.now() };
          },
          { marker, moved, required: settledMoves && marker === 'finalmarker' ? completeText : null },
          { timeout: 30000 }
        );
        return sample.jsonValue();
      }
      try {
        if (auto) {
          child = spawn(process.env.PYTHON, ['-I', 'tests/e2e/editor/watch.py'], {
            stdio: ['pipe', 'pipe', 'inherit'],
            env: {
              ...process.env,
              HOME: config.homeDir,
              XDG_CONFIG_HOME: config.xdgDir,
              XDG_CACHE_HOME: config.homeDir + '/cache',
              XDG_DATA_HOME: config.homeDir + '/data',
            },
          });
          exit = once(child, 'exit');
          const lines = createInterface({ input: child.stdout })[Symbol.asyncIterator]();
          read = async () => {
            while (true) {
              const { value, done } = await lines.next();
              if (done) throw Error('Watcher stopped');
              if (value.startsWith('{')) return JSON.parse(value);
            }
          };
          child.stdin.write(
            JSON.stringify({
              api: config.api,
              graph: native,
              publication: ids[deck].page,
              catalog: path.join(process.env.ROOT, 'template-modules'),
              port,
              completeText: settledMoves ? completeText : null,
            }) + '\n'
          );
          const { opening, ...initial } = await read();
          rec.initial = initial;
          console.log('watcher', rec.initial);
          save();
          assert.ok(rec.initial.outputs.pdf && rec.initial.outputs.html && !rec.initial.error);
          assert.equal(new URL(opening).hostname, '127.0.0.1');
          browser = await chromium.launch({ headless: true });
          preview = await browser.newPage();
          await preview.goto(opening);
          rec.preview = [await visiblePreview(deck + ' topic 1.2', 0)];
          live = true;
        }
        for (const page of [deck, 'Notes']) {
          const before = await getTree(page);
          assert.equal(before.length, ids[page].count);
          const row = before[ids[page].slides ? 2 : 1],
            id = row[0];
          const data = { page, steps: [], before: row[1], id };
          rec.pages.push(data);
          if (cold || !observationOnly || page !== deck) await go(page);
          const target = p.locator('#block-content-' + id + ' .block-title-wrap').first();
          await target.click();
          await p.waitForFunction((uuid) => document.activeElement.id === 'edit-block-' + uuid, id);
          await p.keyboard.press('End');
          await wait(180);
          const level = await p.evaluate(
            () => +document.activeElement.closest('.ls-block').getAttribute('level')
          );
          await p.evaluate(
            ({ id, level }) => {
              const d = (window.trial = { actions: [], values: [], input: [], hidden: 0 });
              const ctrl = (window.trialController = new AbortController());
              const opts = { capture: true, signal: ctrl.signal };
              document.addEventListener('visibilitychange', () => d.hidden++, opts);
              document.addEventListener(
                'input',
                (e) => {
                  if (e.target.tagName === 'TEXTAREA') d.input.push([performance.now(), e.target.value]);
                },
                opts
              );
              document.addEventListener(
                'keydown',
                (e) => {
                  if (d.keys && e.key.length === 1) {
                    const key = { t: e.timeStamp };
                    d.keys.push(key);
                    requestAnimationFrame(() =>
                      requestAnimationFrame(() => (key.frame = performance.now() - key.t))
                    );
                  }
                  if (e.key !== 'Tab') return;
                  const item = { t: e.timeStamp, target: level + (e.shiftKey ? 0 : 1) };
                  d.actions.push(item);
                  function check() {
                    const b = document.activeElement.closest('.ls-block');
                    if (
                      b?.getAttribute('blockid') === id &&
                      +b.getAttribute('level') === item.target &&
                      document.activeElement.tagName === 'TEXTAREA'
                    ) {
                      item.dom = performance.now() - e.timeStamp;
                      requestAnimationFrame(() => (item.frame = performance.now() - e.timeStamp));
                    } else if (performance.now() - e.timeStamp < 7000) requestAnimationFrame(check);
                  }
                  requestAnimationFrame(check);
                },
                opts
              );
              function tick() {
                if (ctrl.signal.aborted) return;
                let e = document.activeElement;
                if (e.id === 'edit-block-' + id && d.values.at(-1)?.[1] !== e.value)
                  d.values.push([performance.now(), e.value]);
                requestAnimationFrame(tick);
              }
              tick();
            },
            { id, level }
          );
          const value = () =>
            p.evaluate(() => [
              document.activeElement.value,
              document.activeElement.closest('.ls-block')?.getAttribute('blockid'),
              document.visibilityState,
              document.activeElement.selectionStart,
              document.activeElement.selectionEnd,
            ]);
          let expected = row[1];
          assert.equal((await value())[0], expected);
          if ((auto || observationOnly) && page === 'Notes') {
            const sample = async () => {
              if (!auto) return null;
              child.stdin.write('check\n');
              return read();
            };
            const window = async (edit) => {
              await p.evaluate(() => {
                window.trial.keys = [];
              });
              const start = await sample(),
                t = Date.now();
              if (edit) await p.keyboard.type(' ordinary edit', { delay: 60 });
              await wait(Math.max(0, 8000 - (Date.now() - t)));
              const end = await sample();
              const duration = Date.now() - t;
              const keys = await p.evaluate(() => window.trial.keys);
              return { start, end, duration, keys };
            };
            data.idle = await window(false);
            data.edit = await window(true);
            expected += ' ordinary edit';
            assert.equal((await value())[0], expected);
          }
          data.start = Date.now();
          for (let i = 0; i < (observationOnly ? 0 : 12); i++) {
            const [a, b] = suffix(i);
            const key = i % 2 ? 'Shift+Tab' : 'Tab';
            const s = { key, at: Date.now() };
            await p.keyboard.type(a, { delay: 25 });
            expected += a;
            s.before = await value();
            await p.keyboard.press(key);
            if (settledMoves || i < 4)
              await p
                .waitForFunction((i) => window.trial.actions[i]?.frame != null, i, { timeout: 7500 })
                .catch(() => {});
            else await wait([0, 40, 80, 150, 150, 80, 40, 0][i - 4]);
            if (settledMoves || i < 4) await wait(400);
            await p.keyboard.type(b, { delay: 18 });
            expected += b;
            s.expected = expected;
            s.after = await value();
            await p
              .waitForFunction((i) => window.trial.actions[i]?.frame != null, i, { timeout: 7500 })
              .catch(() => {});
            await wait(560);
            s.stable = await value();
            s.survived = s.stable[0] === s.before[0] + b;
            data.steps.push(s);
            rec.power.push(power());
            save();
            if (s.stable[1] !== id) {
              console.log('focus changed', i);
              break;
            }
          }
          await p.keyboard.type(' finalmarker', { delay: 40 });
          expected += ' finalmarker';
          await wait(1200);
          data.end = Date.now();
          data.final = await value();
          data.trace = await p.evaluate(() => {
            trialController.abort();
            return window.trial;
          });
          await p.keyboard.press('Escape');
          await wait(2200);
          data.expected = expected;
          data.rendered = await target.innerText({ timeout: 3500 }).catch(() => null);
          data.compare = (list) => ({
            text: list.find((x) => x[0] === id)?.[1],
            matches:
              JSON.stringify(list) ===
              JSON.stringify(before.map((x) => (x[0] === id ? [id, expected, x[2]] : x))),
          });
          data.readback = data.compare(await getTree(page));
          console.log(
            page,
            'native',
            data.readback.matches,
            'actions',
            data.trace.actions.map((a) => Math.round(a.frame)),
            'stable mismatches',
            data.steps.filter((x) => x.stable[0] !== x.expected).length
          );
          if (auto) {
            for (let i = 0; i < 90; i++) {
              child.stdin.write('check\n');
              data.auto = await read();
              if (
                (data.auto.error &&
                  !/^NATIVE_(TIMEOUT|DISCONNECTED|NOT_CONNECTED|SESSION_STALE)/.test(data.auto.error)) ||
                (data.auto.outputs.marker && data.auto.outputs.pdf_marker && !data.auto.busy)
              )
                break;
              await wait(1000);
            }
            save();
            if (settledMoves) assert.ok(data.auto.outputs.complete && data.auto.outputs.pdf_complete);
            if (page === deck && data.auto.outputs.marker)
              rec.preview.push(await visiblePreview('finalmarker', 0));
            console.log(
              'auto',
              data.auto.events.length,
              data.auto.outputs,
              data.auto.error,
              data.auto.methods
            );
          }
          save();
        }
        if (auto && frame) {
          // Drop all notices, including the move. Only independent observation can
          // discover the paragraph. Restore the initial tree for the reload check.
          assert.ok(
            rec.pages.every((page) => !page.auto.error),
            'Worker failed before the move'
          );
          live = false;
          const moved = await call(frame, 'Editor', 'insertBlock', ids.Homebase.page, 'unannouncedmove', {
            sibling: false,
            end: true,
          });
          assert.ok(moved?.uuid);
          for (const [parent, count] of [
            [ids[deck].first, 1],
            [ids.Homebase.page, 0],
          ]) {
            await call(frame, 'Editor', 'moveBlock', moved.uuid, parent, { children: true });
            const until = Date.now() + 90000;
            let status;
            do {
              await wait(1000);
              child.stdin.write('check\n');
              status = await read();
            } while (
              !status.error &&
              Date.now() < until &&
              (status.busy || status.outputs.moved !== count || status.outputs.pdf_moved !== count)
            );
            rec.unannounced ??= [];
            rec.unannounced.push(status);
            save();
            if (settledMoves) assert.ok(status.outputs.complete && status.outputs.pdf_complete);
            assert.equal(status.outputs.moved, count);
            rec.preview.push(await visiblePreview('finalmarker', count));
            assert.equal(rec.preview.at(-1).slide, rec.preview[0].slide);
            save();
            assert.equal(status.outputs.pdf_moved, count);
            assert.ok(status.outputs.marker && status.outputs.pdf_marker);
            assert.ok(!status.error && status.outputs.pdf && !status.busy);
          }
        }
      } finally {
        await browser?.close();
        if (child) {
          live = false;
          child.stdin.end('quit\n');
          await exit;
        }
      }
      await p.reload({ waitUntil: 'domcontentloaded' });
      if (on) await lecturerFrame(p);
      await wait(3000);
      await startServer();
      for (const data of rec.pages) {
        data.reloaded = data.compare(await getTree(data.page));
        delete data.compare;
        await go(data.page);
        data.reopened = await p
          .locator('#block-content-' + data.id + ' .block-title-wrap')
          .first()
          .innerText({ timeout: 5000 })
          .catch(() => null);
        console.log('reloaded', data.page, data.reloaded.matches, data.reopened === data.expected);
      }
      rec.power.push(power());
      save();
      if (observationOnly || settledMoves) {
        for (const d of rec.pages) {
          if (settledMoves) {
            assert.equal(d.steps.length, 12);
            assert.equal(d.trace.actions.length, 12);
            assert.ok(d.trace.actions.every((a) => Number.isFinite(a.frame)));
            assert.ok(d.steps.every((s) => s.stable[0] === s.expected && s.stable[1] === d.id));
          }
          assert.ok(d.readback.matches && d.reloaded.matches && d.reopened === d.expected);
        }
      }
      if (auto) {
        assert.ok(
          rec.pages.every((d) => d.auto.outputs.marker && d.auto.outputs.pdf_marker && !d.auto.error)
        );
        assert.equal(rec.preview.length, 4);
        const starts = (s) => s.events.filter((e) => e[1] === 'started').length;
        const note = rec.pages.find((d) => d.page === 'Notes');
        assert.equal(starts(note.idle.start), starts(note.auto));
      }
      rec.complete = true;
      save();
    },
    {
      name,
      trace: false,
      plugin: on,
      beforePrepare: restore,
      server: true,
      instrumentBundle: (config) => {
        if (mode === 'baseline') previousBuild(config);
      },
    }
  );
}
