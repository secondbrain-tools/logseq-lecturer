// Validation of the Demo graph source against the exported authoring contract
// (demo-graph: Build the Demo graph from reviewed sources). No Logseq is involved.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readSource, checkSource, loadContract, loadSource, entryUuid, formatProblem } from '../source.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const fixture = path.join(here, 'fixtures/source-small');
const contract = await loadContract();

test('the short tour joins the group alongside the existing examples', async () => {
  const { byId } = await loadSource();
  const short = byId.get('short-tour');
  assert.equal(short?.title, 'Logseq Lecturer in 18 slides');
  assert.deepEqual(short.set.outputs, ['presentation', 'document']);
  const members = byId.get('group-demo').children.map(child => child.text);
  for (const id of ['tour', 'cheat-sheet', 'lightning', 'short-tour'])
    assert.ok(members.includes(`[[${byId.get(id).uuid}]]`), id);
});

/** The fixture with one change applied to its parsed files. */
async function changed(change) {
  const raw = await readSource(fixture);
  change(raw);
  return checkSource(raw, contract);
}
const slideOf = raw => raw.files['tour/01-first.yaml'][0].children[0];
const one = (problems, expected) => {
  assert.equal(problems.length, 1, problems.map(formatProblem).join('\n'));
  for (const [key, value] of Object.entries(expected)) {
    if (value instanceof RegExp) assert.match(problems[0][key], value);
    else assert.equal(problems[0][key], value);
  }
};

test('the fixture source is valid and keeps the order of its files', async () => {
  const { problems, pages } = checkSource(await readSource(fixture), contract);
  assert.deepEqual(problems.map(formatProblem), []);
  assert.deepEqual(pages.map(page => [page.title, page.type]), [['Fixture profile', 'design-profile'], ['Fixture tour', 'publication']]);
  const slide = pages[1].children[0].children[0];
  assert.equal(slide.title, 'Columns');
  assert.deepEqual(slide.children.map(child => child.type ?? child.content.kind), ['block', 'image', 'code', 'text']);
});

test('block identities are derived from the entry id and stay the same between runs', async () => {
  const { pages } = checkSource(await readSource(fixture), contract);
  const slide = pages[1].children[0].children[0];
  assert.match(slide.uuid, /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.equal(slide.uuid, entryUuid('0b0f0d6e-52a5-4c8e-9a43-2f1c5a3f7d10', 'columns'));
  assert.notEqual(slide.uuid, entryUuid('0b0f0d6e-52a5-4c8e-9a43-2f1c5a3f7d11', 'columns'));
  // An entry without an id is identified by its parent and its position.
  assert.equal(slide.children[3].uuid, entryUuid('0b0f0d6e-52a5-4c8e-9a43-2f1c5a3f7d10', 'columns/3'));
});

test('references in text and in node fields resolve to derived identities', async () => {
  const { pages } = checkSource(await readSource(fixture), contract);
  const [block, picture] = pages[1].children[0].children[0].children;
  assert.equal(block.text, `A card that refers to [[${picture.uuid}]]`);
  assert.deepEqual(pages[1].set.design_profile, { ref: 'profile' });
});

test('content entries render the text that Logseq stores', async () => {
  const { pages } = checkSource(await readSource(fixture), contract);
  const [, picture, code, text] = pages[1].children[0].children[0].children;
  assert.deepEqual(picture.content, { kind: 'image', asset: 'images/dot.png', alt: 'One dot', native: false });
  assert.equal(code.text, '```python\nprint("hello")\n```');
  assert.equal(text.text, 'Plain text needs no type.');
});

test('an unknown field is reported with file, entry and key', async () => {
  const { problems } = await changed(raw => { slideOf(raw).set.slide_layuot = 'columns'; });
  one(problems, { file: 'tour/01-first.yaml', entry: 'Slide "Columns" (columns)', key: 'slide_layuot', message: /unknown field.*slide_layout/i });
});

test('an unknown type is reported', async () => {
  const { problems } = await changed(raw => { slideOf(raw).children.push({ sldie: 'Typo' }); });
  one(problems, { file: 'tour/01-first.yaml', key: 'sldie', message: /unknown type/i });
});

test('an unknown choice is reported with the offered choices', async () => {
  const { problems } = await changed(raw => { slideOf(raw).set.slide_layout = 'colums'; });
  one(problems, { key: 'slide_layout', message: /"colums".*columns/ });
});

test('a legacy choice and a retired field are rejected', async () => {
  const legacy = await changed(raw => { slideOf(raw).children[0].set.view = 'compare'; });
  one(legacy.problems, { key: 'view', message: /legacy/i });
  const retired = await changed(raw => { slideOf(raw).set.background_size = 'cover'; });
  one(retired.problems, { key: 'background_size', message: /retired/i });
});

test('a field on a type that does not allow it is reported', async () => {
  const { problems } = await changed(raw => { slideOf(raw).set.table_orientation = 'rows'; });
  one(problems, { entry: 'Slide "Columns" (columns)', key: 'table_orientation', message: /not allowed on slide/i });
});

test('untagged content accepts only the fields of its kind', async () => {
  const wrong = await changed(raw => { slideOf(raw).children[2].set.video_loop = true; });
  one(wrong.problems, { key: 'video_loop', message: /code/i });
  const general = await changed(raw => { slideOf(raw).children[1].set.tone = 'info'; });
  one(general.problems, { key: 'tone', message: /needs a type/i });
});

test('constraints of a field are checked', async () => {
  const range = await changed(raw => { slideOf(raw).set.layout_position = 140; });
  one(range.problems, { key: 'layout_position', message: /100/ });
  const integer = await changed(raw => { slideOf(raw).children[0].set.reveal_step = 1.5; });
  one(integer.problems, { key: 'reveal_step', message: /whole number/i });
  const length = await changed(raw => { slideOf(raw).children[1].set.presentation_media_width = 'wide'; });
  one(length.problems, { key: 'presentation_media_width', message: /length/i });
  const lines = await changed(raw => { slideOf(raw).children[2].set.code_highlights = 'first'; });
  one(lines.problems, { key: 'code_highlights' });
  const exclusive = await changed(raw => { raw.files['tour.yaml'].set.outputs = ['presentation', 'none']; });
  one(exclusive.problems, { key: 'outputs', message: /alone/i });
});

test('value types follow the field type', async () => {
  const toggle = await changed(raw => { slideOf(raw).set.hide_title = 'yes'; });
  one(toggle.problems, { key: 'hide_title', message: /true or false/i });
  const text = await changed(raw => { slideOf(raw).set.column_tracks = 12; });
  one(text.problems, { key: 'column_tracks', message: /quote/i });
  const date = await changed(raw => { raw.files['tour.yaml'].set.publication_date = '2026-02-30'; });
  one(date.problems, { key: 'publication_date', message: /date/i });
  const many = await changed(raw => { raw.files['tour.yaml'].set.outputs = 'presentation'; });
  one(many.problems, { key: 'outputs', message: /list/i });
});

test('a node field must refer to an entry of an allowed type', async () => {
  const missing = await changed(raw => { raw.files['tour.yaml'].set.design_profile = '@nowhere'; });
  one(missing.problems, { key: 'design_profile', message: /nowhere/ });
  const wrong = await changed(raw => { raw.files['tour.yaml'].set.design_profile = '@columns'; });
  one(wrong.problems, { key: 'design_profile', message: /design-profile/ });
});

test('a missing asset and an asset of the wrong kind are reported', async () => {
  const missing = await changed(raw => { slideOf(raw).children[1].image = 'images/absent.png'; });
  one(missing.problems, { key: 'image', message: /images\/absent\.png/ });
  const kind = await changed(raw => { delete slideOf(raw).children[1].image; slideOf(raw).children[1].video = 'images/dot.png'; });
  assert.ok(kind.problems.some(problem => problem.key === 'video' && /\.png/.test(problem.message)), kind.problems.map(formatProblem).join('\n'));
});

test('a native asset is the only use of its file, takes no caption and applies to media only', async () => {
  const again = raw => raw.files['tour/01-first.yaml'][0].children[1];
  const twice = await changed(raw => { slideOf(raw).children[1].native = true; });
  one(twice.problems, { key: 'image', message: /used 2 times.*stores a file once per graph/ });
  const once = await changed(raw => { slideOf(raw).children[1].native = true; again(raw).children = []; });
  assert.deepEqual(once.problems.map(formatProblem), []);
  assert.equal(once.byId.get('picture').content.native, true);
  const figure = await changed(raw => { slideOf(raw).children[1].native = true; slideOf(raw).children[1].set.figure_caption = 'A dot'; again(raw).children = []; });
  one(figure.problems, { key: 'figure_caption', message: /takes no caption/ });
  const text = await changed(raw => { slideOf(raw).children[3].native = true; });
  one(text.problems, { key: 'native', message: /Only image, video and diagram/ });
  const value = await changed(raw => { slideOf(raw).children[1].native = 'yes'; });
  one(value.problems, { key: 'native', message: /native: true/ });
});

test('duplicate ids, unresolved references and misplaced types are reported', async () => {
  const duplicate = await changed(raw => { slideOf(raw).children[0].id = 'picture'; });
  one(duplicate.problems, { key: 'id', message: /picture.*twice/i });
  const reference = await changed(raw => { slideOf(raw).children[0].block = 'See [[@gone]]'; });
  one(reference.problems, { key: 'block', message: /gone/ });
  const context = await changed(raw => { raw.files['tour/01-first.yaml'][0].children.push({ 'app-component': 'Outside a Slide' }); });
  one(context.problems, { key: 'app-component', message: /inside.*slide/i });
});

test('an entry needs exactly one type or content key, and no unknown key', async () => {
  const both = await changed(raw => { slideOf(raw).children[3].image = 'images/dot.png'; });
  one(both.problems, { message: /one of/i });
  const none = await changed(raw => { slideOf(raw).children.push({ set: { view: 'card' } }); });
  one(none.problems, { message: /no type/i });
  const extra = await changed(raw => { slideOf(raw).colour = 'red'; });
  one(extra.problems, { key: 'colour', message: /unknown key/i });
});

test('a problem reads as file, entry, key and message', () => {
  assert.equal(formatProblem({ file: 'tour/04-layouts.yaml', entry: 'Slide "Columns" (columns)', key: 'slide_layuot', message: 'Unknown field.' }),
    'tour/04-layouts.yaml: Slide "Columns" (columns): slide_layuot: Unknown field.');
});

test('retired Block types cannot be submitted to a new graph', async () => {
  for (const key of ['callout','question','exercise']) {
    const {problems} = await changed(raw => { slideOf(raw).children.push({[key]:'Old tag'}); });
    one(problems, {key, message:/unknown type/i});
  }
});

test('the dice grid uses one diagram with a numbered caption only in the handout', async () => {
  const { byId } = await loadSource();
  const grid = byId.get('short-grid');
  assert.equal(grid.set.visibility, undefined);
  assert.equal(grid.set.document_figure_caption, 'Each die supplies one coordinate.');
  assert.equal(grid.set.figure_caption, undefined);
  assert.equal(grid.set.presentation_figure_caption, undefined);
  assert.equal(grid.set.figure_label, 'dice-grid');
  assert.equal(grid.set.lightbox, true);
  assert.equal(byId.has('short-grid-live'), false);
});

test('the compact outline is shared by the overlay and the handout', async () => {
  const { byId, entries } = await loadSource();
  const views = byId.get('short-outline-views');
  assert.equal(views.set.visibility, undefined);
  const [native, compact, ribbon] = views.children;
  assert.equal(views.children.length, 3);
  assert.equal(ribbon.set.visibility, 'presentation');
  assert.deepEqual(views.children.map(image => image.content.asset),
    ['screenshots/dice-native.png', 'screenshots/dice-outline.png', 'screenshots/dice-ribbon.png']);
  assert.ok(views.children.every(image => image.set.lightbox));
  assert.deepEqual(views.children.map(image => image.set.presentation_figure_caption),
    ['Plain Logseq', 'Compact controls', 'Slide ribbon']);
  assert.equal(native.set.visibility, 'presentation');
  assert.equal(compact.set.visibility, undefined);
  assert.ok(compact.set.document_figure_caption);
  assert.equal(compact.set.figure_caption, undefined);
  assert.equal(entries.filter(entry => entry.content?.asset === 'screenshots/dice-outline.png').length, 1);
});

test('the speaker example keeps the preview and presenter prompt out of the handout', async () => {
  const { byId } = await loadSource();
  const [preview, , prompt] = byId.get('short-speaker').children;
  assert.equal(preview.content.asset, 'screenshots/dice-speaker.png');
  assert.equal(preview.set.visibility, 'presentation');
  assert.equal(preview.set.lightbox, true);
  assert.deepEqual(prompt.set.note_outputs, ['presentation']);
});
