import { call } from './host.mjs';
import { idOf, uuidOf } from './seed.mjs';
import { readSchema, ensureProperty, ensureTags, fixtureUuid, nativeValue } from './native-schema.mjs';

/** Authored examples, not invented host responses. Source metadata is an
 * explicitly provisional fixture schema pending the M1-02 contract decision. */
export async function seedFixtureGraph(frame) {
  const schema = await readSchema();
  const tags = await ensureTags(frame, schema);
  const fields = {};
  const keys = ['outputs', 'design_profile', 'view', 'tone', 'slide_layout', 'slide_type', 'visibility',
    'column_tracks', 'row_tracks', 'reveal_step', 'page_break', 'figure_label', 'figure_caption', 'bibliography_scope',
    'default_block_view', 'default_block_tone', 'default_slide_layout'];
  for (const key of keys) fields[key] = await ensureProperty(frame, schema.properties.find(p => p.key === key));
  for (const key of keys) for (const type of fields[key].spec.nodeTags || [])
    await call(frame, 'Editor', 'setPropertyNodeTags', uuidOf(fields[key].property), [idOf(tags[type])]);
  const roles = {}, pages = new Set();
  async function page(role, title, type) {
    let node = await call(frame, 'Editor', 'getPage', title);
    if (!node) node = await call(frame, 'Editor', 'createPage', title, {}, { createFirstBlock: false, redirect: false });
    roles[role] = uuidOf(node); pages.add(role);
    if (type) await call(frame, 'Editor', 'addBlockTag', uuidOf(node), uuidOf(tags[type]));
    return node;
  }
  async function block(role, parent, title, type) {
    const uuid = await fixtureUuid(role);
    let node = await call(frame, 'Editor', 'getBlock', uuid);
    if (!node) node = await call(frame, 'Editor', 'insertBlock', roles[parent] || parent, title,
      { sibling: false, end: true, customUUID: uuid });
    else if (node.content !== title) await call(frame, 'Editor', 'updateBlock', uuid, title);
    roles[role] = uuid;
    if (type) await call(frame, 'Editor', 'addBlockTag', uuid, uuidOf(tags[type]));
    return node;
  }
  async function value(role, key, v) { await nativeValue(frame, roles[role], fields[key], v); }
  await page('publication', 'Migration Fixture Publication', 'publication');
  await page('carrier', 'Migration Fixture Carrier');
  await block('blockPublication', 'carrier', 'Shared publication title', 'publication');
  await block('duplicatePublication', 'carrier', 'Shared publication title', 'publication');
  await page('profile', 'Migration Fixture Design Profile', 'design-profile');
  await value('profile', 'default_block_view', 'card'); await value('profile', 'default_block_tone', 'info');
  await value('profile', 'default_slide_layout', 'flow');
  await value('publication', 'design_profile', idOf(await call(frame, 'Editor', 'getPage', roles.profile)));
  await value('publication', 'outputs', ['presentation', 'document']);
  await block('chapter', 'publication', 'Chapter one', 'chapter');
  await block('slide', 'chapter', 'Native standard slide', 'slide');
  await value('slide', 'slide_type', 'standard'); await value('slide', 'slide_layout', 'columns');
  await value('slide', 'column_tracks', '1:2');
  await block('firstContent', 'slide', 'The first actual content block must survive export.');
  await block('group', 'slide', 'Nested group', 'group');
  await value('group', 'view', 'card'); await value('group', 'tone', 'warning');
  await block('table', 'group', 'Native outline table', 'table');
  await value('table', 'view', 'table-band');
  for (const [row, text, cells] of [['header', 'Header', ['Name', 'Value']], ['a', 'Row A', ['Alpha', '0']], ['b', 'Row B', ['Beta', 'false']]]) {
    await block(`table.${row}`, 'table', text);
    for (const [index, cell] of cells.entries()) await block(`table.${row}.${index}`, `table.${row}`, cell);
  }
  await block('quote', 'slide', 'A quotation kept separate from bibliographic contributors.', 'quote');
  await block('note', 'slide', 'A speaker/document note.', 'output-note');
  await block('browser', 'slide', 'Browser pane metadata fixture', 'browser-pane');
  await block('contents', 'slide', 'Placed contents', 'contents');
  await block('bibliography', 'chapter', 'Scoped sources', 'bibliography');
  await value('bibliography', 'bibliography_scope', 'chapter');
  await block('code', 'group', '```python\nprint("native code")\n```');
  await block('math', 'group', '$E = mc^2$');
  await block('titleSlide', 'publication', 'Native title slide', 'slide');
  await value('titleSlide', 'slide_type', 'title');
  await page('publicationGroup', 'Migration Fixture Publication Group', 'publication-group');
  for (const [index, target] of ['blockPublication', 'publication', 'blockPublication'].entries())
    await block(`member.${index}`, 'publicationGroup', `[[${roles[target]}]]`);
  await block('zeroFalse', 'blockPublication', 'Explicit false and zero');
  await value('zeroFalse', 'reveal_step', 0); await value('zeroFalse', 'page_break', false);
  await block('emptyOutputs', 'carrier', 'Explicit empty outputs attempt', 'publication');
  await value('emptyOutputs', 'outputs', []);
  await block('missingOutputs', 'carrier', 'Missing outputs', 'publication');
  await call(frame, 'Editor', 'removeBlockProperty', roles.missingOutputs, fields.outputs.spec.apiKey);
  await page('outsidePage', 'Migration Fixture Outside Page');
  await block('outsideBlock', 'outsidePage', 'Outside block readable label');
  await block('hiddenAncestor', 'publication', 'Hidden ancestor', 'group');
  await value('hiddenAncestor', 'visibility', 'hidden');
  await block('hiddenTarget', 'hiddenAncestor', 'Private fixture label that must not leak');
  await block('internalRef', 'slide', `Internal [[${roles.firstContent}]]`);
  await block('outsideRef', 'slide', `Outside page [[${roles.outsidePage}]] and block [[${roles.outsideBlock}]]`);
  await block('hiddenRef', 'slide', `Hidden target [[${roles.hiddenTarget}]]`);
  const missingUuid = await fixtureUuid('never-created-target');
  const missingText = `Missing node [[${missingUuid}]]`;
  let missingReferenceError = null;
  try { await block('missingRef', 'slide', missingText); }
  catch (error) { missingReferenceError = error.message; }
  // Provisional bibliography fixture fields live only in the disposable graph.
  // M1-02 must choose/vet the actual production mapping before schema freeze.
  const sourceFields = {};
  for (const [key, type] of [['kind', 'default'], ['citation_key', 'default'], ['year', 'number'], ['month', 'number'],
    ['container', 'default'], ['url', 'url'], ['role', 'default'], ['given', 'default'], ['family', 'default'], ['organization', 'default']]) {
    sourceFields[key] = await ensureProperty(frame, { key: `e2e_source_${key}`, apiKey: `e2e_source_${key}`, type, cardinality: 'one' });
  }
  async function sourceValue(role, key, v) { await nativeValue(frame, roles[role], sourceFields[key], v); }
  await page('sourceLibrary', 'Migration Fixture Source Library');
  await block('source.book', 'sourceLibrary', 'A fixture book');
  await sourceValue('source.book', 'kind', 'book'); await sourceValue('source.book', 'year', 2024);
  await sourceValue('source.book', 'month', 3); await sourceValue('source.book', 'citation_key', 'fixture-book');
  await block('source.book.author.0', 'source.book', 'First author');
  await sourceValue('source.book.author.0', 'role', 'author'); await sourceValue('source.book.author.0', 'given', 'Ada'); await sourceValue('source.book.author.0', 'family', 'Example');
  await block('source.book.author.1', 'source.book', 'Organizational author');
  await sourceValue('source.book.author.1', 'role', 'author'); await sourceValue('source.book.author.1', 'organization', 'Fixture Research Group');
  await block('source.book.editor', 'source.book', 'Separate editor');
  await sourceValue('source.book.editor', 'role', 'editor'); await sourceValue('source.book.editor', 'family', 'Editor');
  await block('source.web', 'sourceLibrary', 'A fixture web source');
  await sourceValue('source.web', 'kind', 'webpage'); await sourceValue('source.web', 'url', 'https://example.org/fixture');
  await block('sourceRef', 'slide', `Source metadata target [[${roles['source.book']}]]`);
  const renamedChoice = fields.view.spec.choices.find(c => c.key === 'card');
  await call(frame, 'Editor', 'updateBlock', renamedChoice.uuid, 'Fixture renamed Card');
  return { schema, tags, fields, sourceFields, roles, pageRoles: [...pages], missingUuid, missingReferenceError,
    sourceMapping: { status: 'provisional fixture-only candidate; M1-02 is not frozen',
      nativeBuiltinSourceSchema: false, contributors: 'ordered native children; role distinguishes author/editor; organization is explicit',
      partialDate: 'year=2024, month=3, day absent; no invented day',
      distinction: 'Publication author, quote attribution and source contributors are distinct roles' },
    renamedChoice: { uuid: renamedChoice.uuid, key: 'card', originalLabel: renamedChoice.label, observedLabel: 'Fixture renamed Card' } };
}
