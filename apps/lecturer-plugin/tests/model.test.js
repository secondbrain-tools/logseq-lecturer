import test from 'node:test';
import assert from 'node:assert/strict';
import definition from '../config/schema.js';
import { uuidV5, identity, normalizePrefix, resolveSchema, validateSchema, topologicalTags, inheritedPropertyKeys, attr, entityId, entityUuid, propertyCardinality, assertOwned, mergeSnapshots } from '../src/model.js';

test('UUID v5 matches the RFC reference vector', async () => {
  assert.equal(await uuidV5('www.widgets.com','6ba7b810-9dad-11d1-80b4-00c04fd430c8'),'21f7f8de-8051-5b89-8680-0195ef798b6a');
});
test('stable tag identity does not use visible prefix', async () => {
  const s = await resolveSchema(definition); const slide = s.tags.find(t => t.key === 'slide');
  assert.equal(slide.uuid, await identity('tag:slide'));
  assert.equal((await resolveSchema({...definition,version:2})).tags.find(t => t.key === 'slide').uuid,slide.uuid);
});
test('prefix normalization rejects slashes, empty, CSS and malformed names', () => {
  assert.equal(normalizePrefix(' lp. '),'lp.'); assert.equal(normalizePrefix('publisher'),'publisher.');
  for (const input of ['','p/','lp..','UP','1x','lp "]','x<script>']) assert.throws(() => normalizePrefix(input));
});
test('raw Datalog and SDK entity representations are supported', () => {
  assert.equal(attr({':block/title':'Raw'},'block/title'),'Raw'); assert.equal(attr({title:'SDK'},'block/title'),'SDK');
  assert.equal(entityId({'db/id':42}),42); assert.equal(entityId({id:41}),41); assert.equal(entityUuid({uuid:'abc'}),'abc');
  assert.equal(propertyCardinality({'db/cardinality':':db.cardinality/many'}),'many');
});
test('schema validates all shipped tags and fields', async () => {
  const s = await resolveSchema(definition); assert.equal(s.tags.length,25); assert.ok(s.properties.length > 30);
  const choices = s.properties.flatMap(p => p.choices ?? []); assert.equal(new Set(choices.map(c => c.uuid)).size,choices.length);
});
test('inheritance cycle and missing parent are rejected', () => {
  assert.throws(() => topologicalTags([{key:'a',parents:['b']},{key:'b',parents:['a']}]),/cycle/);
  assert.throws(() => topologicalTags([{key:'a',parents:['missing']}]),/Unknown parent/);
});
test('fields inherit within semantic blocks, not from Lecture to Slide', async () => {
  const s = await resolveSchema(definition);
  assert.ok(inheritedPropertyKeys(s,['callout']).includes('reveal_effect'));
  assert.ok(inheritedPropertyKeys(s,['callout']).includes('callout_kind'));
  assert.ok(!inheritedPropertyKeys(s,['slide']).includes('author'));
});
test('malformed datatype, choice key and unknown field fail before writes', () => {
  const a = structuredClone(definition); a.properties[0].type = 'imaginary'; assert.throws(() => validateSchema(a),/datatype/);
  const b = structuredClone(definition); b.properties[0].choices[0].key = 'bad value'; assert.throws(() => validateSchema(b),/choice/);
  const c = structuredClone(definition); c.tags[0].properties = ['absent']; assert.throws(() => validateSchema(c),/Unknown property/);
});
test('API/Python schema and other plugin ownership is rejected', () => {
  assert.doesNotThrow(() => assertOwned({ident:'plugin.class.logseq-lecturer/Slide'},'class'));
  assert.throws(() => assertOwned({ident:'plugin.class._api/Slide'},'class'),/not owned/);
  assert.throws(() => assertOwned({ident:'plugin.property.other/field'},'property'),/not owned/);
});
test('snapshots retain removed definitions and choices for cleanup accounting', () => {
  const a = {version:1,tags:[{key:'old'}],properties:[{key:'p',choices:[{key:'old'}]}]};
  const b = {version:2,tags:[{key:'new'}],properties:[{key:'p',choices:[{key:'new'}]}]};
  const merged = mergeSnapshots(a,b); assert.equal(merged.tags.length,2); assert.equal(merged.properties[0].choices.length,2);
});
