import fs from 'node:fs/promises';
import path from 'node:path';
import { extensionRoot, profileRoot, writeJson } from './runtime.mjs';
import { call } from './host.mjs';

export const uuidOf = entity => entity?.uuid || entity?.['block/uuid'] || entity?.[':block/uuid'];
export const idOf = entity => entity?.id ?? entity?.['db/id'] ?? entity?.[':db/id'];

/** Native test setup only. No Markdown import, SQLite writes, or SDK simulation. */
export async function seedIdentity(frame, graph) {
  const schema = JSON.parse(await fs.readFile(process.env.LOGSEQ_TEST_SCHEMA || path.join(extensionRoot, 'docs/schema-manifest.json'), 'utf8'));
  const publication = schema.tags.find(t => t.key === 'publication');
  let tag = await call(frame, 'Editor', 'getTag', publication.uuid);
  if (!tag) tag = await call(frame, 'Editor', 'createTag', 'll.Lecture', { uuid: publication.uuid });
  const name = 'Lecturer E2E Identity';
  let page = await call(frame, 'Editor', 'getPage', name);
  if (!page) page = await call(frame, 'Editor', 'createPage', name, {}, { createFirstBlock: false, redirect: false });
  if (!uuidOf(page)) throw new Error('Host did not return a UUID for the test publication page');
  await call(frame, 'Editor', 'addBlockTag', uuidOf(page), publication.uuid);
  const statePath = path.join(profileRoot, 'identity-seed.json');
  let previous;
  try { previous = JSON.parse(await fs.readFile(statePath, 'utf8')); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  if (previous && previous.graph !== graph.url) throw new Error('Seed state belongs to a different graph');
  let block = previous && await call(frame, 'Editor', 'getBlock', previous.blockUuid);
  if (!block) block = await call(frame, 'Editor', 'insertBlock', uuidOf(page), 'Lecturer E2E block publication', { sibling: false, end: true });
  if (!uuidOf(block)) throw new Error('Host did not return a UUID for the block publication');
  await call(frame, 'Editor', 'addBlockTag', uuidOf(block), publication.uuid);
  const state = { graph: graph.url, pageUuid: uuidOf(page), blockUuid: uuidOf(block), publicationTagUuid: publication.uuid };
  await writeJson(statePath, state);
  return state;
}

export async function seedCapabilities(frame, identities) {
  const schema = JSON.parse(await fs.readFile(process.env.LOGSEQ_TEST_SCHEMA || path.join(extensionRoot, 'docs/schema-manifest.json'), 'utf8'));
  const properties = {};
  for (const key of ['outputs', 'visibility', 'reveal_step', 'page_break']) {
    const spec = schema.properties.find(p => p.key === key);
    let property = await call(frame, 'Editor', 'getProperty', spec.apiKey);
    if (!property) {
      await call(frame, 'Editor', 'upsertProperty', spec.apiKey,
        { type: spec.type, cardinality: spec.cardinality, hide: false }, { name: spec.apiKey });
      property = await call(frame, 'Editor', 'getProperty', spec.apiKey);
    }
    const choices = [];
    for (const choice of spec.choices || []) {
      let node = await call(frame, 'Editor', 'getBlock', choice.uuid);
      if (!node) node = await call(frame, 'Editor', 'insertBlock', uuidOf(property), choice.label,
        { sibling: false, end: true, customUUID: choice.uuid });
      await call(frame, 'Editor', 'upsertBlockProperty', choice.uuid, 'logseq.property/created-from-property', idOf(property), { reset: false, entityId: true });
      choices.push(node);
    }
    if (choices.length) await call(frame, 'Editor', 'addPropertyValueChoices', uuidOf(property), choices.map(uuidOf));
    properties[key] = { spec, property, choices };
  }
  await call(frame, 'Editor', 'upsertBlockProperty', identities.pageUuid, properties.outputs.spec.apiKey, properties.outputs.choices.filter(c=>uuidOf(c)!==properties.outputs.spec.choices.find(v=>v.key==='none')?.uuid).map(idOf), { reset: true, entityId: true });
  await call(frame, 'Editor', 'upsertBlockProperty', identities.blockUuid, properties.reveal_step.spec.apiKey, 0, { reset: true });
  await call(frame, 'Editor', 'upsertBlockProperty', identities.blockUuid, properties.page_break.spec.apiKey, false, { reset: true });
  let target = await call(frame, 'Editor', 'getPage', 'Lecturer E2E Reference Target');
  if (!target) target = await call(frame, 'Editor', 'createPage', 'Lecturer E2E Reference Target', {}, { createFirstBlock: false, redirect: false });
  const children = await call(frame, 'Editor', 'getPageBlocksTree', identities.pageUuid);
  // Logseq DB uses UUID-based node links for both Page and Block references.
  const referenceText = `Outside reference [[${uuidOf(target)}]] and block [[${identities.blockUuid}]]`;
  let reference = children.find(n => n.content === referenceText);
  if (!reference) reference = await call(frame, 'Editor', 'insertBlock', identities.pageUuid, referenceText, { sibling: false, end: true });
  let emptyOutputsError = null;
  try { await call(frame, 'Editor', 'upsertBlockProperty', identities.blockUuid, properties.outputs.spec.apiKey, [], { reset: true, entityId: true }); }
  catch (error) { emptyOutputsError = error.message; }
  const afterEmptyOutputs = await call(frame, 'Editor', 'getBlock', identities.blockUuid);
  const beforeRevision = await call(frame, 'Editor', 'getBlock', uuidOf(reference));
  await call(frame, 'Editor', 'updateBlock', uuidOf(reference), referenceText + ' (revision probe)');
  const afterRevision = await call(frame, 'Editor', 'getBlock', uuidOf(reference));
  await call(frame, 'Editor', 'updateBlock', uuidOf(reference), referenceText);
  return { properties, referenceUuid: uuidOf(reference), targetUuid: uuidOf(target), targetId: idOf(target),
    blockId: idOf(afterEmptyOutputs),
    emptyOutputs: { error: emptyOutputsError, raw: afterEmptyOutputs },
    revisions: { before: beforeRevision.updatedAt, after: afterRevision.updatedAt } };
}
