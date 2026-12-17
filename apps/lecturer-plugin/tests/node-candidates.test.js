// The node picker does not offer nodes in Logseq's recycle bin
// (openspec recycled-pages; change apply-settings-and-sources-as-authored).
import test from 'node:test';
import assert from 'node:assert/strict';
import { MemoryGateway } from './mock-gateway.js';
import { nodeCandidates } from '../src/node-candidates.js';

function graph() {
  const g = new MemoryGateway();
  const tag = g.insert({ kind: 'tag', 'block/title': 'DesignProfile' });
  const recycle = g.insert({ 'block/title': 'Recycle', 'block/name': 'recycle' });
  const page = g.insert({ 'block/title': 'Profiles', 'block/name': 'profiles' });
  const kept = g.insert({ 'block/title': 'Handout', 'block/name': 'handout', 'block/tags': [{ 'db/id': tag['db/id'] }] });
  const old = g.insert({ 'block/title': 'Old handout', 'block/name': 'old handout', 'block/tags': [{ 'db/id': tag['db/id'] }],
    'block/parent': { 'db/id': recycle['db/id'] }, 'logseq.property/deleted-at': 1765600000000 });
  const block = g.insert({ 'block/title': 'Block profile', 'block/tags': [{ 'db/id': tag['db/id'] }],
    'block/parent': { 'db/id': page['db/id'] }, 'block/page': { 'db/id': page['db/id'] } });
  return { g, tag, page, kept, old, block };
}

const titles = nodes => nodes.map(n => n['block/title']).sort();

test('the picker offers tagged nodes that are not recycled', async () => {
  const { g, tag } = graph();
  assert.deepEqual(titles(await nodeCandidates(g, [tag['db/id']])), ['Block profile', 'Handout']);
});

test('a block on a recycled page is not offered', async () => {
  const { g, tag, page } = graph();
  g.get(page)['logseq.property/deleted-at'] = 1765600000000;
  assert.deepEqual(titles(await nodeCandidates(g, [tag['db/id']])), ['Handout']);
});

test('ancestors are read in one batch per level', async () => {
  const { g, tag } = graph();
  const calls = [];
  const pullMany = g.pullMany.bind(g);
  g.pullMany = ids => { calls.push(ids.length); return pullMany(ids); };
  await nodeCandidates(g, [tag['db/id']]);
  assert.deepEqual(calls, [1]);
});
