// What the Demo graph must hold for a given source, and how a graph that was
// read from Logseq differs from it. Both functions are pure: the build applies
// the differences, and an empty comparison after the build is its read-back proof.
import path from 'node:path';
import { entryUuid } from './source.mjs';

/** Folder of the plugin's storage below the graph, for files that a field addresses. */
export const STORAGE_FOLDER = 'assets/storages/logseq-lecturer';
/** The page that holds every media file of the source as one native asset block. */
export const MEDIA_PAGE = { id: 'media-library', title: 'Media library' };
export const storageAddress = asset => `../${STORAGE_FOLDER}/${asset}`;

/** A page UUID that this tool derived: version 5. Logseq's own pages use other forms. */
export const isDerivedUuid = uuid => /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(uuid);

const sorted = value => Array.isArray(value) ? [...value].sort() : value;
export const sameValue = (a, b) => JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));

/**
 * The stored form of every page and block of a validated source, in outline order.
 *
 * A node is `{uuid, isPage, parent, index, kind, text, lang, asset, media, type, values, label, file}`.
 * `kind` is how Logseq stores the block: `text`, `code`, `math`, or `asset` for
 * a native asset block, whose text is the title of the asset.
 *
 * Logseq stores a file once per graph. The build therefore keeps every media
 * file as one asset block on the page MEDIA_PAGE, in the order of the file
 * paths, and a media entry is a text block that links its asset with the
 * alternative text as the label: `[alt]([[uuid]])`. `media` names the file of
 * such an entry; `asset` names the file of an asset block.
 * `values` holds the fields of the source and the initial values that the plugin
 * writes itself when a type is assigned, so a fresh build and a rebuild agree.
 */
export function expectedGraph(source) {
  const fields = source.contract.fields;
  const initialValues = type => Object.fromEntries(
    fields.filter(field => field.initialValues && type in field.initialValues).map(field => [field.key, field.initialValues[type]]));
  const firstSlides = new Set();
  const firstSlide = node => {
    for (const child of node.children) {
      if (child.type === 'slide') return child;
      if (child.type === 'publication') continue;
      const found = firstSlide(child);
      if (found) return found;
    }
    return null;
  };
  const nodes = [], storageAssets = new Set(), mediaFiles = new Set();
  const assetUuid = file => entryUuid(source.namespace, `${MEDIA_PAGE.id}/${file}`);
  const visit = (node, parent, index) => {
    if (node.type === 'publication') { const first = firstSlide(node); if (first) firstSlides.add(first); }
    const values = node.type ? initialValues(node.type) : {};
    // The plugin marks the first Slide of a Lecture as its title Slide (contract: firstSlide).
    if (firstSlides.has(node)) values.slide_type = source.contract.firstSlide.startValue;
    for (const [key, value] of Object.entries(node.set)) {
      if (value && typeof value === 'object' && 'ref' in value) values[key] = source.byId.get(value.ref).uuid;
      else if (value && typeof value === 'object' && 'asset' in value) { storageAssets.add(value.asset); values[key] = storageAddress(value.asset); }
      else values[key] = sorted(value);
    }
    const content = node.content;
    // A native entry is the asset block itself, as a file dropped into Logseq is; every other
    // media entry links the asset block of its file on the media page.
    const native = Boolean(content && 'asset' in content && content.native);
    const media = Boolean(content && 'asset' in content && !native);
    if (media) mediaFiles.add(content.asset);
    const link = media ? `[[${assetUuid(content.asset)}]]` : null;
    nodes.push({
      uuid: node.uuid, isPage: Boolean(node.isPage), parent: parent?.uuid ?? null, index,
      kind: native ? 'asset' : content?.kind === 'code' ? 'code' : content?.kind === 'math' ? 'math' : 'text',
      text: node.isPage ? node.title : native ? content.alt || content.asset : media ? (content.alt ? `[${content.alt}](${link})` : link)
        : content?.kind === 'code' || content?.kind === 'math' ? content.value : node.text,
      lang: content?.kind === 'code' ? content.lang : '',
      asset: native ? content.asset : null, media: media ? content.asset : null,
      type: node.type, values, label: node.label, file: node.file,
    });
    node.children.forEach((child, position) => visit(child, node, position));
  };
  source.pages.forEach(page => visit(page, null, 0));
  // The media page comes first: Logseq records a link only to a block that exists.
  const library = [];
  if (mediaFiles.size) {
    const page = entryUuid(source.namespace, MEDIA_PAGE.id);
    const common = { lang: '', media: null, type: null, values: {}, file: 'assets' };
    library.push({ ...common, uuid: page, isPage: true, parent: null, index: 0, kind: 'text', text: MEDIA_PAGE.title, asset: null, label: `Page "${MEDIA_PAGE.title}"` });
    [...mediaFiles].sort().forEach((file, index) => library.push({
      ...common, uuid: assetUuid(file), isPage: false, parent: page, index, kind: 'asset', text: file, asset: file, label: `Asset "${file}"`,
    }));
  }
  return { name: source.name, nodes: [...library, ...nodes], storageAssets: [...storageAssets].sort() };
}

/** The UUIDs that a text links with `[[uuid]]`. */
export const linkedUuids = text => [...new Set([...String(text).matchAll(/\[\[([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\]\]/g)].map(match => match[1]))];

/** The text that inserts a block of the given stored form. */
export function insertText(node) {
  if (node.kind === 'code') return `\`\`\`${node.lang}\n${node.text}\n\`\`\``;
  if (node.kind === 'math') return `$$${node.text}$$`;
  return node.kind === 'asset' ? '' : node.text;
}

/**
 * Differences between the expected nodes and a graph read from Logseq.
 *
 * `actual` is `{pages: Map, blocks: Map, children: Map}`: a page is
 * `{uuid, title, types, values}`, a block `{uuid, page, parent, kind, text, lang,
 * checksum, types, values, links}`, and `children` maps a parent UUID to its child UUIDs
 * in outline order. `links` holds the UUIDs of the blocks and pages that Logseq
 * recorded as linked from the block; a block without `links` is not checked for them. `assetChecksums` maps an asset path to the SHA-256 of its file.
 * Every difference is `{kind, uuid, label, file, detail}` plus what the build needs.
 */
export function compareGraph(expected, actual, assetChecksums = new Map()) {
  const differences = [];
  const add = (kind, node, detail, extra = {}) => differences.push({ kind, uuid: node.uuid, label: node.label, file: node.file, detail, ...extra });
  const byUuid = new Map(expected.nodes.map(node => [node.uuid, node]));
  const expectedChildren = new Map();
  for (const node of expected.nodes) {
    if (node.isPage) continue;
    if (!expectedChildren.has(node.parent)) expectedChildren.set(node.parent, []);
    expectedChildren.get(node.parent).push(node.uuid);
  }
  const compareFields = (node, found) => {
    const types = found.types ?? [];
    if (node.type && !types.includes(node.type)) add('type-missing', node, `The type ${node.type} is not assigned.`, { type: node.type });
    for (const type of types) if (type !== node.type) add('type-extra', node, `The type ${type} is assigned but not in the source.`, { type });
    for (const [key, value] of Object.entries(node.values))
      if (!(key in found.values) || !sameValue(value, found.values[key]))
        add('value', node, `${key} is ${JSON.stringify(found.values[key] ?? null)}, expected ${JSON.stringify(value)}.`, { key, value });
    for (const key of Object.keys(found.values))
      if (!(key in node.values)) add('value-extra', node, `${key} is ${JSON.stringify(found.values[key])} but not in the source.`, { key });
  };
  for (const node of expected.nodes) {
    if (node.isPage) {
      const page = actual.pages.get(node.uuid);
      if (!page) { add('page-missing', node, 'The page does not exist.'); continue; }
      if (page.title !== node.text) add('page-title', node, `The title is ${JSON.stringify(page.title)}.`, { title: page.title });
      compareFields(node, page);
      continue;
    }
    const block = actual.blocks.get(node.uuid);
    if (!block) { add('block-missing', node, 'The block does not exist.'); continue; }
    if (block.kind !== node.kind || block.lang !== node.lang) {
      add('content-kind', node, `The block is stored as ${block.kind}${block.lang ? ` (${block.lang})` : ''}, expected ${node.kind}${node.lang ? ` (${node.lang})` : ''}.`);
      continue;
    }
    if (node.kind === 'asset' && block.checksum !== assetChecksums.get(node.asset)) {
      add('asset', node, `The stored file differs from ${node.asset}.`);
      continue;
    }
    if (block.parent !== node.parent) add('parent', node, 'The block is under another parent.');
    if (block.text !== node.text) add('text', node, `The text is ${JSON.stringify(block.text)}.`);
    // Logseq records a link when the text is saved; the app reads media and citations from these records.
    else if (node.kind === 'text' && block.links) {
      const unrecorded = linkedUuids(node.text).filter(uuid => !block.links.includes(uuid));
      if (unrecorded.length) add('link', node, `Logseq recorded no link to ${unrecorded.join(', ')}.`);
    }
    compareFields(node, block);
  }
  // Order is compared among the blocks that are already where they belong.
  for (const [parent, children] of expectedChildren) {
    const present = children.filter(uuid => actual.blocks.get(uuid)?.parent === parent);
    const found = (actual.children.get(parent) ?? []).filter(uuid => present.includes(uuid));
    if (JSON.stringify(present) !== JSON.stringify(found)) add('order', byUuid.get(parent), 'The children are in another order.', { children });
  }
  const pages = new Set(expected.nodes.filter(node => node.isPage).map(node => node.uuid));
  for (const block of actual.blocks.values()) {
    if (!pages.has(block.page) || byUuid.has(block.uuid)) continue;
    // A stale block is reported once, at the top of its stale subtree.
    const parent = actual.blocks.get(block.parent);
    if (parent && !byUuid.has(parent.uuid)) continue;
    differences.push({ kind: 'block-stale', uuid: block.uuid, label: `Block ${JSON.stringify(block.text.slice(0, 40))}`, file: null, detail: 'The block is not in the source.' });
  }
  for (const page of actual.pages.values())
    if (!pages.has(page.uuid) && isDerivedUuid(page.uuid))
      differences.push({ kind: 'page-stale', uuid: page.uuid, label: `Page ${JSON.stringify(page.title)}`, file: null, detail: 'The page is not in the source.', title: page.title });
  return differences;
}

export const formatDifference = difference =>
  [difference.file, difference.label, difference.detail].filter(Boolean).join(': ');
