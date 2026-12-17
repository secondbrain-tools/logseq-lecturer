import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { extensionRoot } from './runtime.mjs';
import { call } from './host.mjs';
import { idOf, uuidOf } from './seed.mjs';

export async function readSchema() {
 const bytes = await fs.readFile(process.env.LOGSEQ_TEST_SCHEMA || path.join(extensionRoot, 'docs/schema-manifest.json'));
 if (process.env.LOGSEQ_RELEASE_CANDIDATE) {
  const candidate = JSON.parse(await fs.readFile(process.env.LOGSEQ_RELEASE_CANDIDATE, 'utf8'));
  if (createHash('sha256').update(bytes).digest('hex') !== candidate.producerSchemaSha256) throw Error('Fixture schema differs from candidate');
 }
 return JSON.parse(bytes);
}
export async function fixtureUuid(key) {
 const namespace = Buffer.from('6ba7b8119dad11d180b400c04fd430c8','hex');
 const bytes = createHash('sha1').update(namespace).update(`urn:logseq-lecturer:migration-fixture:v1:${key}`).digest().subarray(0,16);
 bytes[6]=(bytes[6]&15)|80;bytes[8]=(bytes[8]&63)|128;
 const h=bytes.toString('hex');return `${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20)}`;
}

export async function ensureProperty(frame, spec) {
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
  return { spec, property, choices };
}

export async function ensureTags(frame, schema) {
  const result = {};
  for (const spec of schema.tags) {
    let tag = await call(frame, 'Editor', 'getTag', spec.uuid);
    if (!tag) tag = await call(frame, 'Editor', 'createTag', `ll.${spec.name}`, { uuid: spec.uuid });
    result[spec.key] = tag;
  }
  for (const spec of schema.tags) for (const parent of spec.parents)
    await call(frame, 'Editor', 'addTagExtends', spec.uuid, schema.tags.find(t => t.key === parent).uuid);
  return result;
}

export async function nativeValue(frame, nodeUuid, field, value) {
  const isReference = field.spec.type === 'node' || Boolean(field.spec.choices);
  let stored = value;
  if (field.spec.choices) {
    const resolve = key => {
      const choice = field.spec.choices.find(c => c.key === key);
      const entity = field.choices.find(c => uuidOf(c) === choice?.uuid);
      if (!entity) throw new Error(`Unknown native choice ${field.spec.key}/${key}`);
      return idOf(entity);
    };
    stored = Array.isArray(value) ? value.map(resolve) : resolve(value);
  }
  await call(frame, 'Editor', 'upsertBlockProperty', nodeUuid, field.spec.apiKey, stored, { reset: true, entityId: isReference });
}
