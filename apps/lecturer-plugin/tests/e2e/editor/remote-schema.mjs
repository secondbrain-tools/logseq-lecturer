import { expect } from '@playwright/test';
import { restore } from './comparison.mjs';
import { withHost } from '../runtime.mjs';
import { readyHost, call } from '../host.mjs';
import { resolveSchema } from '../../../src/model.js';
import { refreshScope } from '../../../src/refresh-scope.js';
import definition from '../../../config/schema.js';
import fs from 'node:fs';

const ids = JSON.parse(fs.readFileSync('ids.json'));
const schema = await resolveSchema(definition);
const slide = schema.tags.find((t) => t.key === 'slide');

// After setup an independent HTTP client edits the schema and assigns the tag.
// The open note receives updates through the native SDK in the same Logseq host.
await withHost(
  async (c) => {
    const { page, config } = c;
    await c.app.context().route('http://127.0.0.1:12316/**', (route) => route.abort());
    const { frame, nativeGraphUuid } = await readyHost(c);
    const remote = async (method, ...args) => {
      const response = await fetch(config.api.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + config.api.token },
        body: JSON.stringify({ method: 'logseq.' + method, args }),
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) throw Error(method + ' failed with HTTP ' + response.status);
      return response.json();
    };
    await page.evaluate(() => window.apis.doAction(['server/do', 'start']));
    await expect.poll(() => remote('App.getCurrentGraph').then((g) => g.path).catch(() => null),
      { timeout: 30000 }).toBe((await call(frame, 'App', 'getCurrentGraph')).path);
    const identity = await remote('DB.datascriptQuery',
      '[:find (pull ?e [*]) :in $ :where [?e :db/ident :logseq.kv/local-graph-uuid]]');
    expect(identity[0][0][':kv/value']).toBe(nativeGraphUuid);
    await frame.evaluate(() => {
      window.logseq.hideMainUI();
      window.samples = [];
      window.logseq.DB.onChanged((event) => window.samples.push(event));
    });
    const checkEvent = async (uuid, expected) => {
      await frame.waitForFunction(
        (id) => window.samples.some((e) => e.blocks?.some((b) => b.uuid === id)), uuid,
        { timeout: 15000 }
      );
      const events = await frame.evaluate((id) =>
        window.samples.splice(0).filter((e) => e.blocks?.some((b) => b.uuid === id)), uuid);
      const scopes = events.map((e) => refreshScope(e)?.plain ?? 'unknown');
      console.log(uuid === slide.uuid ? 'definition' : 'assignment', scopes);
      expect(scopes).toContain(expected);
    };
    const id = ids.Notes.first;
    const host = page.locator('.ls-block[blockid="' + id + '"]');
    const controls = page.locator('.ll-outline-controls[data-ll-node="' + id + '"]');
    const timeout = { timeout: 30000 };
    await call(frame, 'App', 'pushState', 'page', { name: ids.Notes.page });
    await expect(host).toBeVisible(timeout);
    await expect(page.locator('.ll-outline-controls')).toHaveCount(0);
    const before = await remote('Editor.getBlock', id);
    expect(before.uuid).toBe(id);
    expect(before.title ?? before.content).toBeTruthy();
    // The host namespaces HTTP-created tags under a different plugin.
    // Seed the real identity via the Lecturer SDK, then change it externally.
    await call(frame, 'Editor', 'createTag', 'll.' + slide.name, { uuid: slide.uuid });
    await checkEvent(slide.uuid, 'unknown');
    const original = await call(frame, 'Editor', 'getTag', slide.uuid);
    await remote('Editor.updateBlock', slide.uuid, 'Remote Slide');
    await checkEvent(slide.uuid, 'unknown');
    const renamed = await call(frame, 'Editor', 'getTag', slide.uuid);
    expect(renamed.title).toBe('Remote Slide');
    expect(renamed.ident).toBe(original.ident);
    await remote('Editor.addBlockTag', id, slide.uuid);
    await checkEvent(id, false);
    await expect(controls).toHaveCount(1, timeout);
    await remote('Editor.updateBlock', slide.uuid, 'll.' + slide.name);
    await checkEvent(slide.uuid, 'unknown');
    const restored = await call(frame, 'Editor', 'getTag', slide.uuid);
    expect(restored.title).toBe(original.title);
    expect(restored.ident).toBe(original.ident);
    await expect(controls).toHaveCount(1, timeout);
    await remote('Editor.removeBlockTag', id, slide.uuid);
    await expect(controls).toHaveCount(0, timeout);
    const after = await remote('Editor.getBlock', id);
    expect(after.uuid).toBe(id);
    expect(after.title ?? after.content).toBe(before.title ?? before.content);
    await expect(host).toContainText(before.title ?? before.content, timeout);
    console.log('HTTP schema and tag changes observed without reloading. Native text and identity preserved.');
  },
  { name: 'remote-schema', trace: false, beforePrepare: restore, server: true }
);
