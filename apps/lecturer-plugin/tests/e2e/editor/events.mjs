import { installSchema } from './install.mjs';
import { expect } from '@playwright/test';
import { restore } from './comparison.mjs';
import { withHost } from '../runtime.mjs';
import { readyHost, call, initializeGraph } from '../host.mjs';
import { resolveSchema, entityUuid } from '../../../src/model.js';
import { refreshScope } from '../../../src/refresh-scope.js';
import definition from '../../../config/schema.js';
import fs from 'node:fs';

const ids = JSON.parse(fs.readFileSync('ids.json'));
const schema = await resolveSchema(definition);
const slide = schema.tags.find((t) => t.key === 'slide');
await withHost(
  async (c) => {
    const { page } = c;
    const { frame: f, nativeGraphUuid } = await readyHost(c);
    const edit = (name, ...args) => call(f, 'Editor', name, ...args);
    await c.app.context().route('http://127.0.0.1:12316/**', (r) => r.abort());
    await f.evaluate(() => {
      window.logseq.hideMainUI();
      window.samples = [];
      window.logseq.DB.onChanged((event) => window.samples.push(event));
    });
    const scopeFor = async (uuid) => {
      await f.waitForFunction(
        (uuid) => window.samples.some((e) => e.blocks?.some((b) => b.uuid === uuid)),
        uuid,
        { timeout: 15000 }
      );
      const rows = await f.evaluate(
        (uuid) => window.samples.filter((e) => e.blocks?.some((b) => b.uuid === uuid)),
        uuid
      );
      const scopes = rows.map((e) => refreshScope(e)?.plain ?? 'unknown');
      await f.evaluate(() => (window.samples = []));
      return scopes;
    };
    const host = (uuid) => page.locator('.ls-block[blockid="' + uuid + '"]');
    const controls = (uuid) => page.locator('.ll-outline-controls[data-ll-node="' + uuid + '"]');
    const timeout = { timeout: 30000 };
    await call(f, 'App', 'pushState', 'page', { name: ids.Notes.page });
    await expect(host(ids.Notes.first)).toBeVisible(timeout);
    await expect(page.locator('.ll-outline-controls')).toHaveCount(0);
    await edit('updateBlock', ids.Notes.edit, 'Link to [[Homebase]]');
    expect(await scopeFor(ids.Notes.edit)).toContain('unknown');
    await expect(host(ids.Notes.edit)).toContainText('Homebase', timeout);
    await edit('updateBlock', ids.Notes.edit, 'Ordinary content');
    expect(await scopeFor(ids.Notes.edit)).toContain(true);
    await expect(host(ids.Notes.edit)).toContainText('Ordinary content', timeout);
    console.log('references checked');
    await edit('createTag', 'll.' + slide.name, { uuid: slide.uuid });
    expect(await scopeFor(slide.uuid)).toContain('unknown');
    await edit('addBlockTag', ids.Notes.first, slide.uuid);
    expect(await scopeFor(ids.Notes.first)).toContain(false);
    await expect(controls(ids.Notes.first)).toHaveCount(1, timeout);
    console.log('external tag active');
    const second = await initializeGraph({
      ...c,
      config: { ...c.config, graphName: 'Lecturer Empty Graph' },
    });
    expect(second.nativeGraphUuid).not.toBe(nativeGraphUuid);
    await expect(page.locator('.ll-outline-controls')).toHaveCount(0, timeout);
    await second.frame.evaluate(() => window.logseq.hideMainUI());
    const notes = await call(
      second.frame,
      'Editor',
      'createPage',
      'Notes',
      {},
      { createFirstBlock: false, redirect: false }
    );
    const first = await call(second.frame, 'Editor', 'insertBlock', entityUuid(notes), 'Clean graph', {
      sibling: false,
      end: true,
    });
    await call(second.frame, 'App', 'pushState', 'page', { name: entityUuid(notes) });
    await expect(host(entityUuid(first))).toBeVisible(timeout);
    await expect(page.locator('.ll-outline-controls')).toHaveCount(0);
    console.log('clean graph has no old controls');
    await installSchema(second.frame);
    await call(second.frame, 'Editor', 'addBlockTag', entityUuid(first), slide.uuid);
    await expect(controls(entityUuid(first))).toHaveCount(1, timeout);
    await expect(host(entityUuid(first))).toContainText('Clean graph', timeout);
    console.log('installed Slide controls active on previously ordinary page');
  },
  { name: 'events', trace: false, beforePrepare: restore }
);
