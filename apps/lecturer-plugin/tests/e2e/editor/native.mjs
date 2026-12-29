import { power, restore } from './comparison.mjs';
import { withHost } from '../runtime.mjs';
import { setTimeout as wait } from 'node:timers/promises';
import fs from 'node:fs';
import assert from 'node:assert/strict';

const ids = JSON.parse(fs.readFileSync('ids.json'));
const tag = process.env.VERSION || '2.0.2';
const name = 'native-' + tag;
const rec = { tag, power: [power()], cases: [] };
const save = () => fs.writeFileSync(name + '.json', JSON.stringify(rec));
await withHost(
  async ({ app, page: p, config }) => {
    const actual = await app.evaluate(({ app }) => [app.getVersion(), app.getPath('home')]);
    assert.deepEqual(actual, [tag, config.homeDir]);
    assert.ok(!config.api);
    const go = async () => {
      await p.waitForSelector('#root', { state: 'visible' });
      await p
        .locator('.ls-block[blockid]:visible, .journals:visible, .journal-item:visible, .ls-page-title:visible')
        .first()
        .waitFor({ state: 'visible', timeout: 15000 })
        .catch(() => {});
      await wait(1800);
      await p.evaluate((hash) => (location.hash = hash), ids.Notes.hash);
      await p.waitForSelector('#block-content-' + ids.Notes.edit + ' .block-title-wrap', { timeout: 25000 });
      await wait(1800);
      assert.ok(!p.frames().some((f) => f.url().includes('logseq-lecturer_index.html')));
    };
    await go();
    console.log('native only', tag);
    const target = p.locator('#block-content-' + ids.Notes.edit + ' .block-title-wrap').first();
    await target.click();
    await p.keyboard.press('End');
    await wait(500);
    const value = () => p.evaluate(() => document.activeElement.value);
    rec.before = await value();
    let expected = rec.before;
    const seq = [0, 40, 80, 150, 300, 600, 'settled', 'settled', 600, 300, 150, 80, 40, 0, 'settled', 'settled'];
    for (const [i, delay] of seq.entries()) {
      const key = i % 2 ? 'Shift+Tab' : 'Tab';
      const a = ' ' + String.fromCharCode(97 + i) + 'xyz',
        b = 'v' + String.fromCharCode(97 + i);
      const old = await value();
      await p.keyboard.type(a, { delay: 30 });
      const before = await value();
      const start = Date.now();
      await p.keyboard.press(key);
      const moved = () =>
        p.waitForFunction(
          ({ id, level }) =>
            document.activeElement.id === 'edit-block-' + id &&
            document.activeElement.closest('.ls-block')?.getAttribute('level') === String(level),
          { id: ids.Notes.edit, level: 1 - (i % 2) },
          { timeout: 6500 }
        );
      if (delay === 'settled') {
        await moved();
        await wait(400);
      } else await wait(delay);
      const afterMs = Date.now() - start;
      await p.keyboard.type(b, { delay: 25 });
      const immediate = await value();
      await moved();
      await wait(560);
      const stable = await value();
      expected += a + b;
      const result = {
        key,
        delay,
        afterMs,
        old,
        before,
        immediate,
        stable,
        prefixOK: before === old + a,
        seen: immediate === before + b,
        kept: stable === before + b,
      };
      rec.cases.push(result);
      rec.power.push(power());
      save();
      console.log(tag, i, key, delay, afterMs, result.seen, result.kept);
    }
    rec.expected = expected;
    rec.editor = await value();
    await p.keyboard.press('Escape');
    await wait(2600);
    rec.rendered = await target.innerText();
    await p.reload({ waitUntil: 'domcontentloaded' });
    await go();
    rec.reloaded = await target.innerText();
    rec.complete = true;
    save();
    console.log('native result', tag, rec.expected.length - rec.reloaded.length, rec.reloaded === rec.editor);
  },
  { name, trace: false, plugin: false, beforePrepare: restore }
);
