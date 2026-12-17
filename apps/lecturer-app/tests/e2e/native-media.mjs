import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { call } from './host.mjs';
import { fixtureUuid } from './native-schema.mjs';
import { seedAssets } from './assets.mjs';
import { outputRoot, sha256 } from './runtime.mjs';
import { uuidOf } from './seed.mjs';

export async function seedNativeAssets(context, ready, graph) {
  const source = await seedAssets(ready.frame, ready.graph);
  const result = {};
  await call(ready.frame, 'App', 'pushState', 'page', { name: graph.roles.publication });
  for (const [name, expected] of Object.entries(source.assets)) {
    const query = `[:find (pull ?e [*]) :in $ :where [?e :logseq.property.asset/checksum "${expected.sha256}"]]`;
    let rows = await call(ready.frame, 'DB', 'datascriptQuery', query);
    if (!rows.length) {
      const uuid = await fixtureUuid(`asset.${name}`);
      let placeholder = await call(ready.frame, 'Editor', 'getBlock', uuid);
      if (!placeholder) placeholder = await call(ready.frame, 'Editor', 'insertBlock', graph.roles.slide, '',
        { sibling: false, end: true, customUUID: uuid });
      await call(ready.frame, 'Editor', 'editBlock', uuidOf(placeholder));
      await context.page.locator(`textarea#edit-block-${uuid}`).waitFor({ state: 'visible' });
      await context.page.locator('#upload-file').setInputFiles(path.join(outputRoot, 'fixtures', name));
      const deadline = Date.now() + 15_000;
      while (Date.now() < deadline) {
        rows = await call(ready.frame, 'DB', 'datascriptQuery', query);
        if (rows.length) break;
        await context.page.waitForTimeout(150);
      }
    }
    assert.equal(rows.length, 1, `Native asset not created uniquely: ${name}`);
    const raw = rows[0][0];
    const type = raw[':logseq.property.asset/type'];
    const filename = `${raw.uuid}.${type}`;
    const ownedPath = path.join(ready.graph.path, 'assets', filename);
    const bytes = await fs.readFile(ownedPath);
    assert.equal(sha256(bytes), expected.sha256);
    assert.equal(raw[':logseq.property.asset/size'], bytes.length);
    graph.roles[`asset.${type}`] = raw.uuid;
    result[type] = { uuid: raw.uuid, nativeRaw: raw, sha256: expected.sha256, bytes: bytes.length,
      nativeFilename: filename, observedPath: ownedPath, sourceFile: name,
      authoredBy: 'real native #upload-file input, no database or asset-directory patching' };
  }
  await call(ready.frame, 'Editor', 'exitEditingMode');
  return result;
}

export async function seedNativeEmbeds(context, ready, graph) {
  const targetUuid = await fixtureUuid('embed.target');
  const targetTitle = 'Migration fixture unique embed target';
  let target = await call(ready.frame, 'Editor', 'getBlock', targetUuid);
  if (!target) target = await call(ready.frame, 'Editor', 'insertBlock', graph.roles.chapter, targetTitle,
    { sibling: false, end: true, customUUID: targetUuid });
  graph.roles['embed.target'] = targetUuid;
  const observations = [];
  await call(ready.frame, 'Editor', 'exitEditingMode');
  await call(ready.frame, 'App', 'pushState', 'page', { name: graph.roles.carrier });
  for (const key of ['embed.first', 'embed.repeated']) {
    const uuid = await fixtureUuid(key);
    const rawQuery = `[:find (pull ?e [*]) :in $ :where [?e :block/uuid #uuid "${uuid}"]]`;
    let raw = (await call(ready.frame, 'DB', 'datascriptQuery', rawQuery))[0]?.[0];
    if (!raw?.link) {
      if (!raw) await call(ready.frame, 'Editor', 'insertBlock', graph.roles.blockPublication, '', { sibling: false, end: true, customUUID: uuid });
      else await call(ready.frame, 'Editor', 'moveBlock', uuid, graph.roles.blockPublication, { children: true });
      await call(ready.frame, 'App', 'pushState', 'page', { name: graph.roles.carrier });
      await call(ready.frame, 'Editor', 'editBlock', uuid);
      const editor = context.page.locator(`textarea#edit-block-${uuid}`);
      await editor.waitFor({ state: 'visible' });
      await editor.focus();
      await editor.pressSequentially('/Node embed', { delay: 25 });
      await context.page.getByText('Node embed', { exact: true }).waitFor({ state: 'attached' });
      await editor.press('Enter');
      await context.page.getByText('Search for a block', { exact: true }).waitFor({ state: 'attached' });
      await editor.pressSequentially(targetTitle, { delay: 12 });
      // Wait on the actual chooser's result rather than fixed startup sleeps.
      await context.page.locator('#ui__ac', { hasText: targetTitle }).waitFor({ state: 'attached', timeout: 10_000 });
      await editor.press('Enter');
      await call(ready.frame, 'Editor', 'exitEditingMode');
      raw = (await call(ready.frame, 'DB', 'datascriptQuery', rawQuery))[0]?.[0];
    }
    assert.equal(raw?.link?.id, target.id, 'Node embed did not produce a native block/link');
    graph.roles[key] = uuid;
    observations.push({ role: key, uuid, targetUuid, raw,
      authoredBy: 'real /Node embed command and native block chooser' });
  }
  return observations;
}
