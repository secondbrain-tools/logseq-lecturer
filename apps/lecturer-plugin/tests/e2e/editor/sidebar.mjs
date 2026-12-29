import { expect } from '@playwright/test';
import { restore } from './comparison.mjs';
import { withHost } from '../runtime.mjs';
import { call, readyHost } from '../host.mjs';
import { entityUuid } from '../../../src/model.js';
import fs from 'node:fs';

const { Seminar, Homebase, Notes } = JSON.parse(fs.readFileSync('ids.json'));
await withHost(
  async (context) => {
    const { page } = context;
    const { frame } = await readyHost(context);
    const editor = (cmd, ...args) => call(frame, 'Editor', cmd, ...args);
    const go = (id) => call(frame, 'App', 'pushState', 'page', { name: id.page });
    const insert = async (target, content) =>
      entityUuid(await editor('insertBlock', target, content, { sibling: false, end: true }));
    const slide = Seminar.first;
    const group = await insert(Homebase.page, 'Ordinary group');
    const source = '```python\nprint(123)\n```';
    const code = await insert(group, source);
    const controls = (id) => page.locator('.ll-outline-controls[data-ll-node="' + id + '"]');
    const blocks = (id) => page.locator('.ls-block[blockid="' + id + '"]');
    const entries = controls(code).locator('.ll-formatting-entry');
    const timeout = { timeout: 35000 };
    const check = async (count) => {
      await expect(blocks(code)).toHaveCount(count, timeout);
      await expect(entries).toHaveCount(count, timeout);
      for (let i = 0; i < count; i++) {
        await expect(blocks(code).nth(i).locator('.ll-formatting-entry')).toHaveCount(1, timeout);
      }
      await expect(controls(slide)).toHaveCount(count, timeout);
    };
    const move = (parent) => editor('moveBlock', group, parent, { children: true });
    await frame.evaluate(() => window.logseq.hideMainUI());
    await go(Homebase);
    await expect(blocks(code)).toHaveCount(1, timeout);
    await expect(controls(code)).toHaveCount(0);
    await go(Seminar);
    await expect(controls(slide)).toHaveCount(1, timeout);
    console.log('Opening second view');
    await editor('openInRightSidebar', Seminar.page);
    await expect(controls(slide)).toHaveCount(2, timeout);
    console.log('Two slide controls');
    await move(slide);
    await check(2);
    // Logseq stores fenced code as a native Code-block with the body as its title.
    const updated = 'print(456)';
    await editor('updateBlock', code, updated);
    await expect(blocks(code)).toHaveText([/print\(456\)/, /print\(456\)/], timeout);
    await check(2);
    console.log('Both views followed the content change');
    await move(Homebase.page);
    await expect(blocks(code)).toHaveCount(0, timeout);
    await expect(entries).toHaveCount(0);
    await go(Notes);
    await expect(controls(slide)).toHaveCount(1, timeout);
    await blocks(Notes.edit).locator('.block-title-wrap').first().click();
    const typing = page.locator('textarea[id="edit-block-' + Notes.edit + '"]');
    await expect(typing).toBeFocused();
    await page.keyboard.press('End');
    const text = await typing.inputValue();
    await page.keyboard.type(' first');
    await move(slide);
    await check(1);
    await expect(typing).toBeFocused();
    await expect(typing).toHaveValue(text + ' first');
    await page.keyboard.type(' second');
    await move(Homebase.page);
    await expect(blocks(code)).toHaveCount(0, timeout);
    await expect(entries).toHaveCount(0);
    await expect(typing).toBeFocused();
    await expect(typing).toHaveValue(text + ' first second');
    await page.keyboard.press('Escape');
    await go(Homebase);
    await expect(blocks(code)).toHaveCount(1, timeout);
    await expect(controls(code)).toHaveCount(0);
    const saved = await editor('getBlock', code);
    expect(saved.content ?? saved.title).toBe(updated);
    expect(saved.tags.map((tag) => tag.ident)).toEqual([':logseq.class/Code-block']);
    await go(Notes);
    await expect(blocks(Notes.edit)).toContainText(text + ' first second', timeout);
    console.log('Both moves kept the note editor focused and retained its text');
  },
  { name: 'sidebar', trace: false, beforePrepare: restore }
);
