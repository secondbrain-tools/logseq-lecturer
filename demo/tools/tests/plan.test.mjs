// The stored form that the build expects and the comparison that is its read-back
// (demo-graph: Build the Demo graph from reviewed sources). No Logseq is involved.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadSource, readSource, checkSource, loadContract } from '../source.mjs';
import { expectedGraph, compareGraph, insertText, linkedUuids, storageAddress, formatDifference, MEDIA_PAGE } from '../plan.mjs';

const fixture = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures/source-small');
const source = await loadSource(fixture);
const expected = expectedGraph(source);
const node = id => expected.nodes.find(candidate => candidate.uuid === source.byId.get(id).uuid);
const checksums = new Map([['images/dot.png', 'c0ffee']]);

/** A graph as Logseq would return it when it holds exactly the expected nodes. */
function matchingGraph() {
  const pages = new Map(), blocks = new Map(), children = new Map();
  let page = null;
  for (const item of expected.nodes) {
    const fields = { types: item.type ? [item.type] : [], values: structuredClone(item.values) };
    if (item.isPage) { page = item.uuid; pages.set(item.uuid, { uuid: item.uuid, title: item.text, ...fields }); continue; }
    blocks.set(item.uuid, { uuid: item.uuid, page, parent: item.parent, kind: item.kind, text: item.text, lang: item.lang,
      checksum: item.asset ? checksums.get(item.asset) : null, links: linkedUuids(item.text), ...fields });
    if (!children.has(item.parent)) children.set(item.parent, []);
    children.get(item.parent).push(item.uuid);
  }
  return { pages, blocks, children };
}
const kinds = actual => compareGraph(expected, actual, checksums).map(difference => difference.kind);

test('the expected graph lists pages and blocks in outline order with their parents', () => {
  // The media page comes first, so that every link finds its asset block when it is written.
  assert.deepEqual(expected.nodes.map(item => [item.isPage ? 'page' : 'block', item.kind, item.type]), [
    ['page', 'text', null], ['block', 'asset', null],
    ['page', 'text', 'design-profile'], ['page', 'text', 'publication'], ['block', 'text', 'chapter'], ['block', 'text', 'slide'],
    ['block', 'text', 'block'], ['block', 'text', null], ['block', 'code', null], ['block', 'text', null],
    ['block', 'text', 'slide'], ['block', 'text', null]]);
  assert.equal(node('columns').parent, node('first').uuid);
  assert.equal(node('first').parent, node('tour').uuid);
  assert.equal(node('picture').index, 1);
});

test('code and formulas keep their plain text', () => {
  const code = expected.nodes.find(item => item.kind === 'code');
  assert.deepEqual([code.text, code.lang, insertText(code)], ['print("hello")', 'python', '```python\nprint("hello")\n```']);
  assert.equal(insertText({ kind: 'math', text: 'a^2' }), '$$a^2$$');
});

test('a media file is one asset block on the media page; every entry links it with its alternative text', () => {
  const assets = expected.nodes.filter(item => item.kind === 'asset');
  assert.equal(assets.length, 1, 'the file is used twice and stored once');
  const [asset] = assets;
  const page = expected.nodes.find(item => item.uuid === asset.parent);
  assert.deepEqual([page.isPage, page.text, page.type], [true, MEDIA_PAGE.title, null]);
  assert.deepEqual([asset.asset, asset.text, insertText(asset)], ['images/dot.png', 'images/dot.png', '']);
  assert.deepEqual([node('picture').kind, node('picture').text, node('picture').asset, node('picture').media],
    ['text', `[One dot]([[${asset.uuid}]])`, null, 'images/dot.png']);
  assert.equal(node('picture-again').text, `[The dot once more]([[${asset.uuid}]])`);
  assert.equal(insertText(node('picture')), node('picture').text);
  // The values of a media entry stay on the entry, not on the asset.
  assert.equal(node('picture').values.presentation_media_size, 'fixed');
  assert.deepEqual(asset.values, {});
});

test('a native entry is the asset block itself and keeps its file off the media page', async () => {
  const raw = await readSource(fixture);
  raw.files['tour/01-first.yaml'][0].children[0].children[1].native = true;
  raw.files['tour/01-first.yaml'][0].children[1].children = [];
  const checked = checkSource(raw, await loadContract());
  assert.deepEqual(checked.problems, []);
  const graph = expectedGraph({ ...checked, contract: await loadContract() });
  const picture = graph.nodes.find(item => item.uuid === checked.byId.get('picture').uuid);
  assert.deepEqual([picture.kind, picture.asset, picture.media, picture.text, insertText(picture)], ['asset', 'images/dot.png', null, 'One dot', '']);
  assert.equal(picture.parent, checked.byId.get('columns').uuid);
  assert.equal(picture.values.presentation_media_size, 'fixed', 'the values of a native entry are on the asset block');
  assert.equal(graph.nodes.filter(item => item.kind === 'asset').length, 1);
  assert.ok(!graph.nodes.some(item => item.text === MEDIA_PAGE.title), 'no other entry needs the media page');
});

test('values hold the source fields, the plugin\'s initial values and resolved references', () => {
  const tour = node('tour');
  // structure and date_mode are what the plugin writes when a page becomes a Lecture.
  assert.deepEqual(tour.values, { outputs: ['document', 'presentation'], structure: 'chapters', date_mode: 'generation',
    design_profile: node('profile').uuid, publication_date: '2026-12-12' });
  // The first Slide of a Lecture is its title Slide unless the source says otherwise.
  assert.equal(node('columns').values.slide_type, 'title');
  assert.equal(storageAddress('images/logo.png'), '../assets/storages/logseq-lecturer/images/logo.png');
});

test('a graph that holds exactly the expected nodes has no difference', () => {
  assert.deepEqual(compareGraph(expected, matchingGraph(), checksums), []);
});

test('a missing page or block is reported once and not compared further', () => {
  const actual = matchingGraph();
  actual.pages.delete(node('profile').uuid);
  actual.blocks.delete(node('picture').uuid);
  actual.children.get(node('columns').uuid).splice(1, 1);
  assert.deepEqual(kinds(actual), ['page-missing', 'block-missing']);
});

test('text, title, type and value differences are reported with what the build needs', () => {
  const actual = matchingGraph();
  actual.pages.get(node('tour').uuid).title = 'Old title';
  actual.blocks.get(node('first').uuid).text = 'Old chapter';
  actual.blocks.get(node('first').uuid).types = ['slide'];
  const slide = actual.blocks.get(node('columns').uuid);
  slide.values.slide_layout = 'rows';
  slide.values.hide_title = true;
  delete slide.values.layout_ratio;
  const differences = compareGraph(expected, actual, checksums);
  assert.deepEqual(differences.map(difference => [difference.kind, difference.key ?? difference.type ?? difference.title ?? '']), [
    ['page-title', 'Old title'], ['text', ''], ['type-missing', 'chapter'], ['type-extra', 'slide'],
    ['value', 'slide_layout'], ['value', 'layout_ratio'], ['value-extra', 'hide_title']]);
  assert.equal(differences.find(difference => difference.key === 'slide_layout').value, 'columns');
  assert.match(formatDifference(differences[4]), /^tour\/01-first\.yaml: Slide "Columns" \(columns\): slide_layout is "rows", expected "columns"\.$/);
});

test('choices of a field with several values are compared as a set', () => {
  const actual = matchingGraph();
  actual.pages.get(node('tour').uuid).values.outputs = ['presentation', 'document'];
  assert.deepEqual(kinds(actual), []);
});

test('another stored form or another file replaces the block', () => {
  const asset = expected.nodes.find(item => item.kind === 'asset');
  const stored = matchingGraph();
  stored.blocks.get(asset.uuid).kind = 'text';
  assert.deepEqual(kinds(stored), ['content-kind']);
  const language = matchingGraph();
  [...language.blocks.values()].find(block => block.kind === 'code').lang = 'js';
  assert.deepEqual(kinds(language), ['content-kind']);
  const file = matchingGraph();
  file.blocks.get(asset.uuid).checksum = 'another';
  assert.deepEqual(kinds(file), ['asset']);
});

test('a link that Logseq did not record is a difference; a graph read without links is not checked for them', () => {
  const unrecorded = matchingGraph();
  unrecorded.blocks.get(node('picture').uuid).links = [];
  const differences = compareGraph(expected, unrecorded, checksums);
  assert.deepEqual(differences.map(difference => [difference.kind, difference.uuid]), [['link', node('picture').uuid]]);
  assert.match(differences[0].detail, /recorded no link to [0-9a-f-]{36}/);
  const unread = matchingGraph();
  for (const block of unread.blocks.values()) delete block.links;
  assert.deepEqual(kinds(unread), []);
});

test('order and parent differences are reported for the parent and the block', () => {
  const order = matchingGraph();
  order.children.get(node('columns').uuid).reverse();
  const reordered = compareGraph(expected, order, checksums);
  assert.deepEqual(reordered.map(difference => [difference.kind, difference.uuid]), [['order', node('columns').uuid]]);
  assert.equal(reordered[0].children.length, 4);
  const moved = matchingGraph();
  const picture = node('picture').uuid;
  moved.blocks.get(picture).parent = node('first').uuid;
  moved.children.get(node('columns').uuid).splice(1, 1);
  moved.children.get(node('first').uuid).push(picture);
  assert.deepEqual(kinds(moved), ['parent']);
});

test('blocks and derived pages that the source does not contain are stale', () => {
  const actual = matchingGraph();
  const tour = node('tour').uuid;
  actual.blocks.set('stale-1', { uuid: 'stale-1', page: tour, parent: node('columns').uuid, kind: 'text', text: 'Left over', lang: '', checksum: null, types: [], values: {} });
  actual.blocks.set('stale-2', { uuid: 'stale-2', page: tour, parent: 'stale-1', kind: 'text', text: 'Its child', lang: '', checksum: null, types: [], values: {} });
  actual.children.get(node('columns').uuid).push('stale-1');
  actual.pages.set('0b0f0d6e-52a5-5c8e-9a43-2f1c5a3f7d10', { uuid: '0b0f0d6e-52a5-5c8e-9a43-2f1c5a3f7d10', title: 'Removed page', types: [], values: {} });
  // A page that Logseq created itself is never touched.
  actual.pages.set('00000004-1294-7765-6000-000000000000', { uuid: '00000004-1294-7765-6000-000000000000', title: 'Library', types: [], values: {} });
  const differences = compareGraph(expected, actual, checksums);
  assert.deepEqual(differences.map(difference => [difference.kind, difference.uuid]), [['block-stale', 'stale-1'], ['page-stale', '0b0f0d6e-52a5-5c8e-9a43-2f1c5a3f7d10']]);
});
