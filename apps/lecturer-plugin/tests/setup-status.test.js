import test from 'node:test';
import assert from 'node:assert/strict';
import definition from '../config/schema.js';
import { resolveSchema } from '../src/model.js';
import { schemaFingerprint, deriveSetupStatus, summarizePlan, optionsDiffer } from '../src/setup-status.js';

const formatDate = iso => iso.slice(0, 16).replace('T', ' ');
const status = checkpoint => deriveSetupStatus({ checkpoint, fingerprint:'abc', formatDate });

test('Setup status: no checkpoint or a defaults-only record is not checked on this device', () => {
  for (const checkpoint of [undefined, {}, { authoringDefaults:{} }, { phase:'uninstalled', prefix:'ll.' }]) {
    const s = status(checkpoint);
    assert.equal(s.kind, 'unchecked');
    assert.equal(s.title, 'Not checked on this device');
    assert.deepEqual(s.primary, { action:'review', label:'Review and install' });
    assert.match(s.text, /may already contain Lecturer tags/);
    assert.doesNotMatch(s.text, /empty|not installed/i);
  }
});

test('Setup status: matching fingerprint is up to date without a primary action', () => {
  const s = status({ phase:'installed', installedAt:'2026-11-30T08:00:00.000Z', verifiedAt:'2026-12-01T09:14:00.000Z', schemaFingerprint:'abc' });
  assert.equal(s.kind, 'current');
  assert.equal(s.primary, null);
  assert.equal(s.recordedAt, '2026-12-01T09:14:00.000Z');
  assert.match(s.text, /2026-12-01 09:14/);
});

test('Setup status: a different fingerprint offers Review and update', () => {
  const s = status({ phase:'installed', installedAt:'2026-11-30T08:00:00.000Z', schemaFingerprint:'old' });
  assert.equal(s.kind, 'update');
  assert.deepEqual(s.primary, { action:'review', label:'Review and update' });
});

test('Setup status: an installation without fingerprint needs a check', () => {
  const s = status({ phase:'installed', installedAt:'2026-11-30T08:00:00.000Z' });
  assert.equal(s.kind, 'check');
  assert.deepEqual(s.primary, { action:'verify', label:'Check installation' });
});

test('Setup status: interrupted operations show the last step and Review changes', () => {
  const failed = status({ phase:'failed', lastStep:'Attach fields', schemaFingerprint:'abc' });
  assert.equal(failed.kind, 'stopped');
  assert.equal(failed.lastStep, 'Attach fields');
  assert.match(failed.text, /Attach fields/);
  assert.deepEqual(failed.primary, { action:'review', label:'Review changes' });
  assert.equal(status({ phase:'installing', lastStep:'Define tags' }).kind, 'stopped');
  assert.equal(status({ phase:'uninstalling' }).lastStep, 'Remove unused schema');
});

test('schema fingerprint ignores prefix and labels but detects definition changes', async () => {
  const schema = await resolveSchema(definition);
  const base = schemaFingerprint(schema);
  assert.notEqual(schemaFingerprint({ ...schema, version:schema.version-1 }), base);
  assert.match(base, /^[0-9a-f]{40}$/);
  const relabeled = { ...schema, tags:schema.tags.map(t => ({ ...t, name:'X' + t.name })), properties:schema.properties.map(p => ({ ...p, label:'Other ' + p.label, description:'changed' })) };
  assert.equal(schemaFingerprint(relabeled), base);
  const reordered = { ...schema, tags:[...schema.tags].reverse(), properties:[...schema.properties].reverse() };
  assert.equal(schemaFingerprint(reordered), base);
  const retyped = { ...schema, properties:schema.properties.map((p, i) => i === 0 ? { ...p, type:p.type === 'number' ? 'default' : 'number' } : p) };
  assert.notEqual(schemaFingerprint(retyped), base);
  const withChoice = { ...schema, properties:schema.properties.map(p => p.choices?.length ? { ...p, choices:[...p.choices, { uuid:'00000000-0000-5000-8000-000000000000', key:'new', label:'New' }] } : p) };
  assert.notEqual(schemaFingerprint(withChoice), base);
});

test('preview summary shows only non-zero kinds in author terms', () => {
  const changes = [
    ...Array.from({ length:12 }, (_, i) => ({ action:'create-tag', key:'t' + i, title:'ll.T' + i })),
    ...Array.from({ length:3 }, (_, i) => ({ action:'create-property', key:'p' + i, title:'P' + i }))
  ];
  const s = summarizePlan({ changes, conflicts:[], notes:[], conflictDetails:[], noteDetails:[] });
  assert.deepEqual(s.lines, ['12 new tags', '3 new fields']);
  assert.deepEqual(s.conflicts, []);
  assert.equal(s.notesLine, '');
  assert.equal(s.empty, false);
});

test('preview summary condenses kept names into one line without technical identifiers', () => {
  const s = summarizePlan({
    changes:[{ action:'create-property', key:'a', title:'A' }, { action:'create-property', key:'b', title:'B' }],
    conflicts:[], notes:['n1','n2','n3','n4'],
    conflictDetails:[], noteDetails:Array.from({ length:4 }, (_, i) => ({ kind:'tag-title-kept', title:'My tag ' + i }))
  });
  assert.deepEqual(s.lines, ['2 new fields']);
  assert.equal(s.notesLine, '4 custom tag titles are kept');
  for (const text of [...s.lines, s.notesLine]) assert.doesNotMatch(text, /uuid|cardinality|[0-9a-f]{8}-|type/i);
  const mixed = summarizePlan({ changes:[], noteDetails:[{ kind:'tag-title-kept', title:'A' }, { kind:'field-label-kept', title:'B' }] });
  assert.equal(mixed.notesLine, '1 custom tag title and 1 custom field label are kept');
});

test('preview summary states each conflict with its visible title and a next step', () => {
  const s = summarizePlan({
    changes:[], conflicts:['Tag title already exists: ll.Slide', 'Property Layout: expected default/one; found number/one. Explicit migration required.'],
    conflictDetails:[{ kind:'tag-title-taken', title:'ll.Slide' }, { kind:'property-shape', title:'Layout' }]
  });
  assert.equal(s.conflicts.length, 2);
  assert.match(s.conflicts[0], /"ll\.Slide" is already used by another tag\. Rename that tag or choose another prefix/);
  assert.match(s.conflicts[1], /"Layout".*explicit migration/);
  assert.doesNotMatch(s.conflicts[1], /cardinality|number\/one/);
  assert.equal(s.empty, false);
  const undescribed = summarizePlan({ changes:[], conflicts:['legacy text'] });
  assert.equal(undescribed.conflicts.length, 1, 'a conflict without details still blocks confirmation');
});

test('preview summary reports nothing to change', () => {
  assert.equal(summarizePlan({ changes:[], conflicts:[], notes:[] }).empty, true);
});

test('Options indicator reflects non-default values', () => {
  assert.equal(optionsDiffer({ prefix:'ll.', resetNames:false, hideEmpty:true }), false);
  assert.equal(optionsDiffer({ prefix:'pub.', resetNames:false, hideEmpty:true }), false, 'the prefix is renamed under Maintenance');
  assert.equal(optionsDiffer({ prefix:'ll.', resetNames:true, hideEmpty:true }), true);
  assert.equal(optionsDiffer({ prefix:'ll.', resetNames:false, hideEmpty:false }), true);
});

test('Setup status: secondary actions and repair after a failed check', () => {
  const current = { phase:'installed', installedAt:'2026-11-30T08:00:00.000Z', schemaFingerprint:'abc' };
  assert.deepEqual(status(current).secondary, { action:'verify', label:'Check installation' });
  assert.deepEqual(status({ phase:'installed', installedAt:'2026-11-30T08:00:00.000Z' }).secondary, { action:'review', label:'Review and update' });
  const failed = deriveSetupStatus({ checkpoint:current, fingerprint:'abc', checkFailed:true, formatDate });
  assert.equal(failed.kind, 'current');
  assert.deepEqual(failed.primary, { action:'review', label:'Review changes' });
  assert.match(failed.text, /last check found problems/);
  const update = deriveSetupStatus({ checkpoint:{ ...current, schemaFingerprint:'old' }, fingerprint:'abc', checkFailed:true, formatDate });
  assert.equal(update.primary.label, 'Review and update', 'an available update keeps its own action');
});

test('rename summary gives one example and marks a rename-only review', () => {
  const changes = ['Slide','Lecture','Chapter'].map(name => ({ action:'rename-tag', key:name, title:'pub.' + name, from:'ll.' + name }));
  const s = summarizePlan({ changes });
  assert.deepEqual(s.lines, ['3 renamed tags, for example ll.Slide → pub.Slide']);
  assert.equal(s.onlyRenames, true);
  const mixed = summarizePlan({ changes:[...changes, { action:'create-property', key:'x', title:'X' }] });
  assert.equal(mixed.onlyRenames, false);
});
