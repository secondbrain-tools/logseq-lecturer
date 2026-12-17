// The Demo graph source: outline files and assets under demo/graph.
// readSource reads the files. checkSource validates them against the exported
// authoring contract and returns the outline that the build writes. Neither
// starts Logseq, so a faulty source is reported before anything is written.
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { validateAuthoringValue } from '../../apps/lecturer-plugin/src/authoring-contract.js';
import { detectContent } from '../../apps/lecturer-plugin/src/content-context.js';

const here = path.dirname(fileURLToPath(import.meta.url));
export const repositoryRoot = path.resolve(here, '../..');
export const defaultSourceDirectory = path.join(repositoryRoot, 'demo/graph');
export const contractPath = path.join(repositoryRoot, 'apps/lecturer-plugin/docs/authoring-contract.json');

/** Untagged content of a block, by entry key. */
export const CONTENT_KEYS = ['text', 'code', 'math', 'image', 'video', 'diagram'];
/** File types of media content; Logseq stores such a block as a native asset. */
export const MEDIA_EXTENSIONS = {
  image: ['png', 'jpg', 'jpeg', 'gif', 'webp'],
  video: ['mp4', 'webm', 'mov'],
  diagram: ['drawio', 'svg'],
};
const ENTRY_KEYS = ['id', 'set', 'children', 'demonstrates', 'lang', 'alt', 'native'];
const PAGE_KEYS = ['page', 'id', 'type', 'set', 'children', 'include'];
const ID_PATTERN = /^[a-z0-9][a-z0-9-]*$/;
const REFERENCE = /\[\[@([^\]\s]+)\]\]/g;
/** Types whose descendants they give a context to (contract: nearest structure ancestor). */
const CONTEXT_TYPES = new Set(['publication', 'publication-group', 'chapter', 'slide', 'design-profile', 'source']);

export async function loadContract(file = contractPath) {
  return JSON.parse(await fs.readFile(file, 'utf8'));
}

/** UUID version 5 of an entry id in the namespace of the graph. */
export function entryUuid(namespace, id) {
  const bytes = createHash('sha1').update(Buffer.from(namespace.replaceAll('-', ''), 'hex')).update(id).digest().subarray(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x50;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.toString('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export const formatProblem = ({ file, entry, key, message }) =>
  [file, entry, key, message].filter(Boolean).join(': ');

async function listFiles(directory, prefix = '') {
  const found = [];
  let entries;
  try { entries = await fs.readdir(directory, { withFileTypes: true }); }
  catch (error) { if (error.code === 'ENOENT') return found; throw error; }
  for (const entry of entries) {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) found.push(...await listFiles(path.join(directory, entry.name), relative));
    else found.push(relative);
  }
  return found;
}

/**
 * Reads graph.yaml, the page files it lists and the outline files they include.
 * YAML 1.1 is used so that this reader and PyYAML, which the coverage test of the
 * app uses, read every value alike: an unquoted `off` is a boolean for both.
 */
export async function readSource(directory = defaultSourceDirectory) {
  const read = async file => parse(await fs.readFile(path.join(directory, file), 'utf8'), { version: '1.1' });
  const graph = await read('graph.yaml');
  const files = {};
  for (const file of graph.pages ?? []) {
    files[file] = await read(file);
    for (const page of [files[file]].flat())
      for (const included of page?.include ?? []) files[included] ??= await read(included);
  }
  return { directory, graph, files, assets: new Set(await listFiles(path.join(directory, 'assets'))) };
}

const quoted = text => JSON.stringify(String(text).length > 48 ? `${String(text).slice(0, 45)}…` : String(text));
const capital = text => text.charAt(0).toUpperCase() + text.slice(1);
const describeValues = values => values.map(value => `"${value}"`).join(', ');

/**
 * Content kinds of an entry as the plugin detects them on the stored block
 * (content-context.js): a code block is code whatever its language, a formula is
 * math, a native asset has the kind of its file type, and text is read for
 * Markdown tables, inline formulas and fences.
 */
function contentKinds(content) {
  if (!content) return [];
  if (content.kind === 'text') return detectContent(content.value).kinds;
  return [content.kind];
}

/** The fields the ribbon offers on untagged content inside a Slide (formatting-context.js). */
function contextualField(key, kinds) {
  const has = kind => kinds.includes(kind);
  const media = ['image', 'video', 'diagram'].some(has);
  return has('code') && ['code_line_numbers', 'code_highlights', 'code_width', 'code_max_height', 'code_break_lines'].includes(key)
    || media && /^(?:(?:presentation_|document_)?media_)/.test(key)
    || (has('image') || has('diagram')) && key === 'lightbox'
    || has('video') && key === 'video_loop'
    || has('diagram') && key.startsWith('drawio_')
    || ['image', 'diagram', 'table'].some(has) && ['figure_caption', 'presentation_figure_caption', 'document_figure_caption', 'figure_label', 'figure_reference'].includes(key);
}

/**
 * Validates the parsed source and returns `{problems, name, namespace, pages, entries}`.
 * Every problem names the file, the entry and the offending key or value.
 */
export function checkSource(raw, contract) {
  const problems = [];
  const types = new Map(contract.types.filter(type => !type.abstract && !type.legacy).map(type => [type.key, type]));
  const fields = new Map(contract.fields.map(field => [field.key, field]));
  const namespace = raw.graph?.namespace;
  const report = (node, key, message) => problems.push({ file: node.file, entry: node.label, key, message });
  if (typeof raw.graph?.name !== 'string' || !raw.graph.name.trim())
    problems.push({ file: 'graph.yaml', key: 'name', message: 'The graph needs a name.' });
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(namespace ?? ''))
    problems.push({ file: 'graph.yaml', key: 'namespace', message: 'The namespace must be a lower-case UUID; block identities are derived from it.' });
  if (problems.length) return { problems, name: raw.graph?.name, namespace, pages: [], entries: [] };

  const byId = new Map();
  const entries = [];
  const register = node => {
    if (node.explicitId) {
      if (!ID_PATTERN.test(node.id)) report(node, 'id', `The id "${node.id}" must consist of lower-case letters, digits and hyphens.`);
      else if (byId.has(node.id)) report(node, 'id', `The id "${node.id}" is used twice; the other use is ${byId.get(node.id).label} in ${byId.get(node.id).file}.`);
      else byId.set(node.id, node);
    }
    entries.push(node);
  };

  function normalizeEntry(source, file, parent, index) {
    const node = { file, parent, set: {}, children: [], demonstrates: [], type: null, content: null, title: '', text: null,
      explicitId: typeof source?.id === 'string', id: typeof source?.id === 'string' ? source.id : `${parent.id}/${index}` };
    node.uuid = entryUuid(namespace, node.id);
    if (!source || typeof source !== 'object' || Array.isArray(source)) {
      node.label = `Entry ${index + 1} of ${parent.label}`;
      report(node, undefined, 'An entry must be a mapping with a type or content key.');
      return node;
    }
    const keys = Object.keys(source);
    const typeKeys = keys.filter(key => types.has(key));
    const contentKeys = keys.filter(key => CONTENT_KEYS.includes(key));
    const unknown = keys.filter(key => !types.has(key) && !CONTENT_KEYS.includes(key) && !ENTRY_KEYS.includes(key));
    const head = typeKeys[0] ?? contentKeys[0] ?? unknown[0];
    const headValue = head === undefined ? '' : source[head];
    node.label = head === undefined ? `Entry ${index + 1} of ${parent.label}`
      : `${capital(head)} ${quoted(headValue ?? '')}${node.explicitId ? ` (${node.id})` : ''}`;
    register(node);

    if (typeKeys.length > 1) report(node, typeKeys[1], `An entry has one type; choose one of ${describeValues(typeKeys)}.`);
    if (contentKeys.length > 1) report(node, contentKeys[1], `An entry has one content; choose one of ${describeValues(contentKeys)}.`);
    if (!typeKeys.length && !contentKeys.length) {
      // A first key that is neither a type nor content is most likely a misspelt type.
      if (unknown.length) report(node, unknown[0], `Unknown type "${unknown[0]}". Types: ${[...types.keys()].join(', ')}; content: ${CONTENT_KEYS.join(', ')}.`);
      else report(node, undefined, 'The entry has no type and no content key.');
      unknown.shift();
    }
    for (const key of unknown) report(node, key, `Unknown key "${key}". An entry accepts a type or content key and ${ENTRY_KEYS.join(', ')}.`);

    if (typeKeys.length) {
      node.type = typeKeys[0];
      const title = source[node.type];
      if (title != null && typeof title !== 'string') report(node, node.type, 'The title must be text; quote a value that YAML reads as a number or a date.');
      node.title = typeof title === 'string' ? title : '';
      if (contentKeys.length && node.title) report(node, contentKeys[0], `Give either a title or ${contentKeys[0]} content: this entry has one of them as its block text.`);
    }
    if (contentKeys.length) {
      const kind = contentKeys[0], value = source[kind];
      if (typeof value !== 'string' || !value.trim()) report(node, kind, `The ${kind} content must be non-empty text.`);
      else if (kind in MEDIA_EXTENSIONS) {
        node.content = { kind, asset: value, alt: typeof source.alt === 'string' ? source.alt : '', native: source.native === true };
        checkAsset(node, kind, value, MEDIA_EXTENSIONS[kind]);
      } else if (kind === 'code') {
        node.content = { kind, value: value.replace(/\n$/, ''), lang: typeof source.lang === 'string' ? source.lang : '' };
      } else node.content = { kind, value: value.replace(/\n$/, '') };
    }
    if ('lang' in source && contentKeys[0] !== 'code') report(node, 'lang', 'A language applies to code content only.');
    if ('alt' in source && !(contentKeys[0] in MEDIA_EXTENSIONS)) report(node, 'alt', 'An alternative text applies to image, video and diagram content only.');
    // The alternative text becomes the label of the link to the asset.
    else if (typeof source.alt === 'string' && /[[\]\n]/.test(source.alt)) report(node, 'alt', 'An alternative text is one line without square brackets.');
    if ('native' in source) {
      if (!(contentKeys[0] in MEDIA_EXTENSIONS)) report(node, 'native', 'Only image, video and diagram content can be a native asset.');
      else if (source.native !== true) report(node, 'native', 'Write "native: true", or leave the key out for a block that links the asset of the media page.');
    }
    if ('demonstrates' in source) {
      const marks = [source.demonstrates].flat();
      if (marks.some(mark => typeof mark !== 'string' || !mark)) report(node, 'demonstrates', 'Use a marker or a list of markers.');
      else node.demonstrates = marks;
    }
    if (node.type) checkContext(node);
    node.rawSet = source.set;
    if ('children' in source) {
      if (!Array.isArray(source.children)) report(node, 'children', 'Children must be a list of entries.');
      else node.children = source.children.map((child, position) => normalizeEntry(child, file, node, position));
    }
    return node;
  }

  function checkAsset(node, key, asset, extensions) {
    const extension = path.extname(asset).slice(1).toLowerCase();
    if (!extensions.includes(extension)) report(node, key, `"${asset}" is not a file for ${key}; expected ${extensions.map(e => `.${e}`).join(', ')}.`);
    else if (!raw.assets.has(asset)) report(node, key, `The asset "${asset}" does not exist under assets/.`);
  }

  function checkContext(node) {
    const contexts = types.get(node.type).contexts;
    if (!contexts.length) return;
    let ancestor = node.parent;
    while (ancestor && !CONTEXT_TYPES.has(ancestor.type)) ancestor = ancestor.parent;
    if (!ancestor || !contexts.includes(ancestor.type))
      report(node, node.type, `${capital(node.type)} must be inside one of: ${contexts.join(', ')}; it is inside ${ancestor ? `a ${ancestor.type}` : 'an untyped page'}.`);
  }

  const insideSlide = node => {
    for (let ancestor = node.parent; ancestor; ancestor = ancestor.parent) {
      if (ancestor.type === 'slide') return true;
      if (CONTEXT_TYPES.has(ancestor.type)) return false;
    }
    return false;
  };

  function checkSet(node) {
    const source = node.rawSet;
    delete node.rawSet;
    // An entry without type and content is reported once; its fields have nothing to apply to.
    if (source == null || !node.isPage && !node.type && !node.content) return;
    if (typeof source !== 'object' || Array.isArray(source)) { report(node, 'set', 'set must be a mapping of field keys to values.'); return; }
    const kinds = contentKinds(node.content);
    for (const [key, value] of Object.entries(source)) {
      const field = fields.get(key);
      if (!field) {
        const near = [...fields.keys()].filter(known => distance(known, key) <= 2);
        report(node, key, `Unknown field "${key}".${near.length ? ` Did you mean ${near.join(' or ')}?` : ''}`);
        continue;
      }
      const status = field.semantics.status;
      if (status !== 'implemented') { report(node, key, `The field is ${status} and cannot be authored.`); continue; }
      if (node.type) {
        if (!field.allowedTypes.includes(node.type)) { report(node, key, `The field is not allowed on ${node.type}; it is allowed on ${field.allowedTypes.join(', ')}.`); continue; }
      } else if (!contextualField(key, kinds)) {
        report(node, key, field.allowedTypes.includes('block')
          ? (field.semantics.contentKinds.length ? `The field does not apply to ${node.content?.kind ?? 'this'} content.` : 'The field needs a type on the entry, for example block.')
          : `The field is not allowed on untagged content; it is allowed on ${field.allowedTypes.join(', ')}.`);
        continue;
      } else if (!insideSlide(node)) {
        report(node, key, 'Untagged content takes Lecturer formatting only inside a Slide.');
        continue;
      }
      const stored = checkValue(node, field, value);
      if (stored !== undefined) node.set[key] = stored;
    }
  }

  function checkValue(node, field, value) {
    const key = field.key, constraints = field.constraints;
    const fail = message => { report(node, key, message); return undefined; };
    if (field.choices?.length) {
      const many = field.cardinality === 'many';
      if (many && !Array.isArray(value)) return fail('The field takes a list of choices.');
      if (!many && Array.isArray(value)) return fail('The field takes one choice.');
      const values = many ? value : [value];
      const offered = field.choices.filter(choice => !choice.legacy).map(choice => choice.key);
      for (const item of values) {
        if (typeof item !== 'string') return fail(`Quote the choice ${JSON.stringify(item)}: YAML reads it as ${typeof item === 'boolean' ? 'a boolean' : 'a ' + typeof item}.`);
        const choice = field.choices.find(candidate => candidate.key === item);
        if (!choice) return fail(`Unknown choice "${item}". Choices: ${offered.join(', ')}.`);
        if (choice.legacy) return fail(`"${item}" is a legacy choice and cannot be authored. Choices: ${offered.join(', ')}.`);
      }
      if (many && values.length > 1 && values.some(item => constraints.exclusiveChoices.includes(item)))
        return fail(`${describeValues(constraints.exclusiveChoices)} must be chosen alone.`);
      if (many && new Set(values).size !== values.length) return fail('A choice is listed twice.');
      return many ? [...values] : value;
    }
    if (field.type === 'checkbox') return typeof value === 'boolean' ? value : fail('The field takes true or false.');
    if (field.type === 'number') {
      if (typeof value !== 'number' || !Number.isFinite(value)) return fail('The field takes a number.');
      if (constraints.integer && !Number.isInteger(value)) return fail('The field takes a whole number.');
      if (constraints.min != null && value < constraints.min || constraints.max != null && value > constraints.max)
        return fail(`The value must be ${constraints.min != null ? `at least ${constraints.min}` : ''}${constraints.min != null && constraints.max != null ? ' and ' : ''}${constraints.max != null ? `at most ${constraints.max}` : ''}.`);
      return value;
    }
    if (field.type === 'node') {
      if (typeof value !== 'string' || !value.startsWith('@')) return fail('The field refers to another entry or page: write "@" and its id.');
      return { ref: value.slice(1) };
    }
    // Lists of artifact IDs and JSON objects may be written as YAML; the field stores JSON text.
    if (constraints.validation === 'json-artifact-list' && Array.isArray(value)) value = JSON.stringify(value);
    if (constraints.validation === 'json-object' && value && typeof value === 'object' && !Array.isArray(value)) value = JSON.stringify(value);
    if (typeof value !== 'string') return fail(`The field takes text; quote the value ${JSON.stringify(value)}.`);
    if (!value.trim()) return fail('The value is empty; remove the key to leave the field unset.');
    if (field.type === 'date') {
      const date = new Date(`${value}T00:00:00Z`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value)
        return fail(`"${value}" is not a calendar date in the form YYYY-MM-DD.`);
      return value;
    }
    if (field.type === 'url') {
      let url;
      try { url = new URL(value); } catch { return fail(`"${value}" is not an absolute address.`); }
      return ['http:', 'https:'].includes(url.protocol) ? value : fail('The address must start with http:// or https://.');
    }
    if (value.startsWith('asset:')) {
      const asset = value.slice('asset:'.length);
      if (!raw.assets.has(asset)) return fail(`The asset "${asset}" does not exist under assets/.`);
      return { asset };
    }
    // The same rules as the ribbon applies to a typed value.
    try { validateAuthoringValue({ label: 'The value', validation: constraints.validation, exclusiveChoices: constraints.exclusiveChoices }, value); }
    catch (error) { return fail(error.message.replace(/^The value: /, '').replace(/^./, first => first.toUpperCase())); }
    return value;
  }

  function normalizePage(source, file, index) {
    const page = { file, parent: null, isPage: true, set: {}, children: [], demonstrates: [], content: null, text: null,
      type: null, title: typeof source?.page === 'string' ? source.page : '',
      explicitId: typeof source?.id === 'string', id: typeof source?.id === 'string' ? source.id : `page-${file}-${index}` };
    page.uuid = entryUuid(namespace, page.id);
    page.label = `Page ${quoted(page.title)}${page.explicitId ? ` (${page.id})` : ''}`;
    if (!source || typeof source !== 'object' || Array.isArray(source)) { report(page, undefined, 'A page file holds a page mapping or a list of them.'); return page; }
    register(page);
    if (!page.title.trim()) report(page, 'page', 'The page needs a title.');
    for (const key of Object.keys(source)) if (!PAGE_KEYS.includes(key)) report(page, key, `Unknown key "${key}". A page accepts ${PAGE_KEYS.join(', ')}.`);
    if ('type' in source) {
      if (!types.has(source.type)) report(page, 'type', `Unknown type "${source.type}". Types: ${[...types.keys()].join(', ')}.`);
      else page.type = source.type;
    }
    page.rawSet = source.set;
    const lists = [];
    if ('children' in source) {
      if (!Array.isArray(source.children)) report(page, 'children', 'Children must be a list of entries.');
      else lists.push([file, source.children]);
    }
    for (const included of source.include ?? []) {
      const content = raw.files[included];
      if (!Array.isArray(content)) problems.push({ file: included, message: 'An included outline file holds a list of entries.' });
      else lists.push([included, content]);
    }
    let position = 0;
    for (const [origin, list] of lists) for (const child of list) page.children.push(normalizeEntry(child, origin, page, position++));
    return page;
  }

  const pages = [];
  for (const file of raw.graph.pages ?? []) [raw.files[file]].flat().forEach((source, index) => pages.push(normalizePage(source, file, index)));
  const titles = new Map();
  for (const page of pages) {
    if (titles.has(page.title)) report(page, 'page', `The page title ${quoted(page.title)} is used twice.`);
    titles.set(page.title, page);
  }

  // Fields and references are checked once every id is known.
  for (const node of entries) checkSet(node);
  // Logseq stores a file once per graph, so a native asset is the only use of its file.
  const uses = new Map();
  for (const node of entries) if (node.content?.asset) uses.set(node.content.asset, (uses.get(node.content.asset) ?? 0) + 1);
  for (const node of entries) {
    if (!node.content?.native) continue;
    if (uses.get(node.content.asset) > 1) report(node, node.content.kind, `"${node.content.asset}" is used ${uses.get(node.content.asset)} times. A native asset is the only use of its file, because Logseq stores a file once per graph.`);
    const figure = ['figure_caption', 'presentation_figure_caption', 'document_figure_caption', 'figure_label', 'figure_reference'].filter(key => key in node.set);
    if (figure.length) report(node, figure[0], 'A native asset takes no caption, label or reference text: the app would show the picture a second time (todo.md A7). Leave out "native" for a figure.');
  }
  const resolveText = (node, key, text) => text.replace(REFERENCE, (match, id) => {
    const target = byId.get(id);
    if (!target) { report(node, key, `The reference [[@${id}]] names no entry or page.`); return match; }
    return `[[${target.uuid}]]`;
  });
  for (const node of entries) {
    const headKey = node.type ?? node.content?.kind;
    if (node.content?.kind === 'code') node.text = `\`\`\`${node.content.lang}\n${node.content.value}\n\`\`\``;
    else if (node.content?.kind === 'math') node.text = `$$${node.content.value}$$`;
    else if (node.content?.kind === 'text') node.text = resolveText(node, 'text', node.content.value);
    else if (!node.content) node.text = resolveText(node, headKey, node.title);
    if (node.content?.alt) node.content.alt = resolveText(node, 'alt', node.content.alt);
    for (const [key, value] of Object.entries(node.set)) {
      if (typeof value === 'string') node.set[key] = resolveText(node, key, value);
      else if (value && typeof value === 'object' && 'ref' in value) {
        const target = byId.get(value.ref), allowed = fields.get(key).constraints.nodeTags;
        if (!target) report(node, key, `The reference @${value.ref} names no entry or page.`);
        else if (allowed.length && !allowed.includes(target.type)) report(node, key, `@${value.ref} is ${target.type ? `a ${target.type}` : 'untyped'}; the field refers to ${allowed.join(' or ')}.`);
      }
    }
  }
  return { problems, name: raw.graph.name, namespace, pages, entries, byId };
}

/** Edit distance, for the suggestion on a misspelt field. */
function distance(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 3;
  const row = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    let previous = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const current = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, previous + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], row[j - 1]);
      previous = current;
    }
  }
  return row[b.length];
}

/** Reads and validates the source; throws with every problem if it is faulty. */
export async function loadSource(directory = defaultSourceDirectory) {
  const [raw, contract] = [await readSource(directory), await loadContract()];
  const checked = checkSource(raw, contract);
  if (checked.problems.length) {
    const error = new Error(`The Demo graph source has ${checked.problems.length} problem${checked.problems.length === 1 ? '' : 's'}:\n${checked.problems.map(formatProblem).join('\n')}`);
    error.problems = checked.problems;
    throw error;
  }
  return { ...checked, directory, contract, assets: raw.assets };
}
