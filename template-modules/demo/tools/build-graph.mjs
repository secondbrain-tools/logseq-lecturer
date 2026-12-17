#!/usr/bin/env node
// Build the Demo graph: validate the source, open the isolated Logseq, install
// the Lecturer schema through the plugin's Setup, write pages, blocks, types,
// values and assets through Logseq's editing interface for plugins, and read
// everything back. Every step is an update by derived UUID, so a second run
// changes only what differs and repairs an interrupted one.
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { loadSource, defaultSourceDirectory } from './source.mjs';
import { expectedGraph, compareGraph, formatDifference, insertText, isDerivedUuid, STORAGE_FOLDER } from './plan.mjs';
import { withDemoGraph } from './host.mjs';

const MAX_PASSES = 5;
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const pause = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));
const uuidSet = uuid => `#uuid "${uuid}"`;

/** Installs or updates the Lecturer schema with the Setup panel's own actions. */
export async function ensureSchema(host, log = () => {}) {
  const { frame } = host;
  await frame.evaluate(() => window.logseq.showMainUI());
  const title = frame.locator('#setup-status-title');
  await frame.waitForFunction(() => {
    const text = document.getElementById('setup-status-title')?.textContent ?? '';
    return text && !/^Connecting/.test(text);
  }, undefined, { timeout: 60_000 });
  const before = (await title.innerText()).trim();
  let installed = false;
  if (before !== 'Up to date') {
    const primary = frame.locator('#setup-primary');
    await primary.waitFor({ state: 'visible', timeout: 30_000 });
    if (await primary.getAttribute('data-action') !== 'review')
      throw new Error(`Setup reports "${before}" and offers "${(await primary.innerText()).trim()}"; the build expects the review of an installation.`);
    log(`Setup reports "${before}". Installing the Lecturer schema; a first installation takes several minutes.`);
    await primary.click();
    await frame.locator('#confirm-install').waitFor({ state: 'visible', timeout: 180_000 });
    log(`Setup review: ${(await frame.locator('#setup-review-lines li').allInnerTexts()).join('; ')}.`);
    await frame.locator('#confirm-install').click();
    let last = '';
    const deadline = Date.now() + 30 * 60_000;
    for (;;) {
      const status = (await frame.locator('#install-progress-status').innerText()).trim();
      if (/^Installation (complete|stopped)/.test(status)) { last = status; break; }
      if (status !== last) { last = status; log(`Setup: ${status}`); }
      if (Date.now() > deadline) throw new Error(`The schema installation did not finish in 30 minutes; last status: ${status}`);
      await pause(1000);
    }
    if (!/complete/.test(last)) throw new Error(`Setup stopped the installation: ${(await frame.locator('#install-progress-step').innerText()).trim()}`);
    installed = true;
  }
  const after = (await title.innerText()).trim();
  if (after !== 'Up to date') throw new Error(`Setup reports "${after}" after the installation.`);
  await frame.evaluate(() => window.logseq.hideMainUI());
  return { installed, status: after };
}

/** Reads and writes the Demo graph through the plugin's access to Logseq. */
class GraphAccess {
  constructor(host, source) {
    this.host = host; this.contract = source.contract; this.directory = source.directory;
    this.prefix = `:plugin.property.${this.contract.pluginId}/`;
    this.fields = new Map(this.contract.fields.map(field => [field.key, field]));
    // A derived field is maintained by the plugin itself; the build neither writes nor compares it.
    this.fieldByAttribute = new Map(this.contract.fields.filter(field => field.semantics.status !== 'derived').map(field => [this.prefix + field.apiKey, field]));
    this.entityIds = new Map();
    this.counts = {};
  }
  count(name) { this.counts[name] = (this.counts[name] ?? 0) + 1; }
  call(scope, method, ...args) { return this.host.call(scope, method, ...args); }

  async entityId(uuid, optional = false) {
    if (!this.entityIds.has(uuid)) {
      const entity = await this.call('Editor', 'getBlock', uuid) ?? await this.call('Editor', 'getPage', uuid);
      if (optional && entity == null) return null;
      if (!Number.isInteger(entity?.id)) throw new Error(`Logseq has no entity ${uuid}; is the Lecturer schema installed?`);
      this.entityIds.set(uuid, entity.id);
    }
    return this.entityIds.get(uuid);
  }

  /** Entity IDs of the Lecturer types, to read assigned types from raw rows. */
  async typeIds() {
    if (!this.typesById) {
      this.typesById = new Map();
      for (const type of this.contract.types) {
        // Fresh installations omit retired tags. Older graphs can still carry them.
        const id = await this.entityId(type.uuid, type.legacy);
        if (id !== null) this.typesById.set(id, type.key);
      }
    }
    return this.typesById;
  }

  async resolveEntities(ids) {
    const resolved = new Map();
    const list = [...new Set(ids)];
    for (let start = 0; start < list.length; start += 200) {
      const rows = await this.host.query(`[:find (pull ?e [:db/id :block/uuid :block/title :logseq.property/value :block/journal-day]) :where [?e :block/uuid] [(contains? #{${list.slice(start, start + 200).join(' ')}} ?e)]]`);
      for (const [row] of rows) resolved.set(row.id, row);
    }
    return resolved;
  }

  /** The pages of the Demo graph and their blocks, in the form that compareGraph reads. */
  async read(expected) {
    const typesById = await this.typeIds();
    const wanted = new Set(expected.nodes.filter(node => node.isPage).map(node => node.uuid));
    const pageRows = (await this.host.query('[:find (pull ?p [*]) :where [?p :block/tags ?c] [?c :db/ident :logseq.class/Page]]'))
      // A deleted page stays in Logseq's recycle bin; it is no longer part of the graph's content.
      .map(([row]) => row).filter(row => !(':logseq.property/deleted-at' in row) && (wanted.has(row.uuid) || isDerivedUuid(row.uuid)));
    const rows = [];
    for (const page of pageRows) {
      const found = await this.host.query(`[:find (pull ?b [*]) :where [?p :block/uuid ${uuidSet(page.uuid)}] [?b :block/page ?p]]`);
      // A text or number value is an entity of its own below the block; it is not outline content.
      for (const [row] of found) if (!(':logseq.property/created-from-property' in row)) rows.push({ ...row, pageUuid: page.uuid });
    }
    const uuidById = new Map([...pageRows, ...rows].map(row => [row.id, row.uuid]));
    const references = [];
    for (const row of [...pageRows, ...rows])
      for (const [attribute, value] of Object.entries(row))
        if (this.fieldByAttribute.has(attribute)) for (const item of [value].flat()) if (Number.isInteger(item?.id)) references.push(item.id);
    const entities = await this.resolveEntities(references);
    const fieldsOf = row => {
      const types = [row.tags ?? []].flat().map(tag => typesById.get(tag.id)).filter(Boolean);
      const values = {};
      for (const [attribute, raw] of Object.entries(row)) {
        const field = this.fieldByAttribute.get(attribute);
        if (field) values[field.key] = this.readValue(field, raw, entities);
      }
      return { types, values };
    };
    const pages = new Map(pageRows.map(row => [row.uuid, { uuid: row.uuid, title: row.title, ...fieldsOf(row) }]));
    const blocks = new Map(), children = new Map();
    for (const row of rows) {
      const display = String(row[':logseq.property.node/display-type'] ?? '').replace(/^:/, '');
      const checksum = row[':logseq.property.asset/checksum'] ?? null;
      const parent = uuidById.get(row.parent?.id) ?? null;
      blocks.set(row.uuid, {
        uuid: row.uuid, page: row.pageUuid, parent, order: row.order,
        kind: checksum ? 'asset' : display === 'code' ? 'code' : display === 'math' ? 'math' : 'text',
        text: row.title ?? '', lang: display === 'code' ? row[':logseq.property.code/lang'] ?? '' : '', checksum, ...fieldsOf(row),
        links: [row.refs ?? []].flat().map(reference => uuidById.get(reference?.id)).filter(Boolean),
      });
      if (!children.has(parent)) children.set(parent, []);
      children.get(parent).push(row.uuid);
    }
    for (const list of children.values()) list.sort((a, b) => (blocks.get(a).order < blocks.get(b).order ? -1 : blocks.get(a).order > blocks.get(b).order ? 1 : 0));
    return { pages, blocks, children };
  }

  readValue(field, raw, entities) {
    const one = item => {
      if (!Number.isInteger(item?.id)) return item;
      const entity = entities.get(item.id);
      if (!entity) return `unresolved entity ${item.id}`;
      if (field.choices?.length) return field.choices.find(choice => choice.uuid === entity.uuid)?.key ?? `unknown choice ${entity.title}`;
      if (field.type === 'date') { const day = String(entity['journal-day'] ?? ''); return `${day.slice(0, 4)}-${day.slice(4, 6)}-${day.slice(6, 8)}`; }
      if (field.type === 'node') return entity.uuid;
      if (field.type === 'number') return entity[':logseq.property/value'] ?? entity.value;
      return entity.title;
    };
    return field.cardinality === 'many' ? [raw].flat().map(one).sort() : one(Array.isArray(raw) ? raw[0] : raw);
  }

  async writeValue(uuid, key, value) {
    const field = this.fields.get(key);
    let stored = value, entity = false;
    if (field.choices?.length) {
      const idOf = choice => this.entityId(field.choices.find(candidate => candidate.key === choice).uuid);
      stored = field.cardinality === 'many' ? await Promise.all(value.map(idOf)) : await idOf(value);
      entity = true;
    } else if (field.type === 'date') {
      const journal = await this.call('Editor', 'createJournalPage', value);
      if (!Number.isInteger(journal?.id)) throw new Error(`Logseq created no journal page for ${value}.`);
      stored = journal.id; entity = true;
    } else if (field.type === 'node') { stored = await this.entityId(value); entity = true; }
    await this.call('Editor', 'upsertBlockProperty', uuid, field.apiKey, stored, entity ? { reset: true, entityId: true } : { reset: true });
    this.count('values written');
  }

  /** Files that a field addresses are kept in the plugin's storage below the graph. */
  async syncStorage(assets) {
    const root = path.join(this.host.graph.path, STORAGE_FOLDER);
    for (const asset of assets) {
      const bytes = await fs.readFile(path.join(this.directory, 'assets', asset));
      const stored = await fs.readFile(path.join(root, asset)).catch(() => null);
      if (stored && stored.equals(bytes)) continue;
      await this.host.frame.evaluate(([name, data]) => window.logseq.Assets.makeSandboxStorage().setItem(name, { type: 'Buffer', data }), [asset, [...bytes]]);
      this.count('storage files written');
    }
  }

  /** Turns an empty block into a native asset, the way a file is added in Logseq. */
  async upload(node) {
    const { window } = this.host;
    await this.call('App', 'pushState', 'page', { name: node.uuid });
    await this.call('Editor', 'editBlock', node.uuid);
    await window.locator(`textarea#edit-block-${node.uuid}`).waitFor({ state: 'visible', timeout: 20_000 });
    await window.locator('#upload-file').setInputFiles(path.join(this.directory, 'assets', node.asset));
    const deadline = Date.now() + 30_000;
    for (;;) {
      const rows = await this.host.query(`[:find ?c :where [?b :block/uuid ${uuidSet(node.uuid)}] [?b :logseq.property.asset/checksum ?c]]`);
      if (rows.length) break;
      if (Date.now() > deadline) throw new Error(`Logseq did not store ${node.asset} as an asset of ${node.label}.`);
      await pause(150);
    }
    await this.call('Editor', 'exitEditingMode');
    await this.call('Editor', 'updateBlock', node.uuid, node.text);
    this.count('assets uploaded');
  }

  /** One pass: applies the differences in an order in which each step finds what it needs. */
  async apply(expected, actual, differences) {
    const byUuid = new Map(expected.nodes.map(node => [node.uuid, node]));
    const of = kind => differences.filter(difference => difference.kind === kind);
    // Pages.
    for (const difference of of('page-missing')) {
      const node = byUuid.get(difference.uuid);
      await this.call('Editor', 'createPage', node.text, {}, { createFirstBlock: false, redirect: false, customUUID: node.uuid });
      this.count('pages created');
    }
    for (const difference of of('page-title')) {
      // Logseq 2.0.2 identifies the page to rename by its UUID.
      await this.call('Editor', 'renamePage', difference.uuid, byUuid.get(difference.uuid).text);
      this.count('pages renamed');
    }
    // A block whose stored form differs is removed and written again with its subtree.
    const missing = new Set(of('block-missing').map(difference => difference.uuid));
    for (const difference of [...of('content-kind'), ...of('asset')]) {
      if (missing.has(difference.uuid)) continue;
      await this.call('Editor', 'removeBlock', difference.uuid);
      this.count('blocks replaced');
      const subtree = [difference.uuid];
      while (subtree.length) {
        const uuid = subtree.pop();
        missing.add(uuid);
        for (const node of expected.nodes) if (node.parent === uuid) subtree.push(node.uuid);
        for (const child of actual.children.get(uuid) ?? []) if (byUuid.has(child)) subtree.push(child);
      }
    }
    const reorder = new Map(of('order').map(difference => [difference.uuid, difference.children]));
    const childrenOf = parent => expected.nodes.filter(node => node.parent === parent).map(node => node.uuid);
    const uploads = [];
    for (const node of expected.nodes) {
      if (node.isPage || !missing.has(node.uuid)) continue;
      // Appending keeps the order only below a parent that is itself new or empty.
      const siblings = (actual.children.get(node.parent) ?? []).filter(uuid => !missing.has(uuid));
      if (siblings.length) reorder.set(node.parent, childrenOf(node.parent));
      await this.call('Editor', 'insertBlock', node.parent, insertText(node), { sibling: false, end: true, customUUID: node.uuid });
      this.count('blocks created');
      if (node.kind === 'asset') uploads.push(node);
    }
    for (const node of uploads) await this.upload(node);
    if (uploads.length) await this.call('Editor', 'exitEditingMode');
    for (const difference of of('parent')) {
      if (missing.has(difference.uuid)) continue;
      const node = byUuid.get(difference.uuid);
      await this.call('Editor', 'moveBlock', node.uuid, node.parent, { children: true });
      reorder.set(node.parent, childrenOf(node.parent));
      this.count('blocks moved');
    }
    for (const [parent, children] of reorder) {
      // Only "first child of" and "after a sibling" are used; both were observed to hold in Logseq 2.0.2.
      await this.call('Editor', 'moveBlock', children[0], parent, { children: true });
      for (let index = 1; index < children.length; index += 1)
        await this.call('Editor', 'moveBlock', children[index], children[index - 1], { before: false });
      this.count('parents reordered');
    }
    for (const difference of of('text')) {
      if (missing.has(difference.uuid)) continue;
      await this.call('Editor', 'updateBlock', difference.uuid, byUuid.get(difference.uuid).text);
      this.count('texts updated');
    }
    // A link is recorded when a text is saved while its target exists. Logseq ignores a save
    // that changes nothing but white space, so the text is saved once without its links.
    for (const difference of of('link')) {
      if (missing.has(difference.uuid)) continue;
      const { text } = byUuid.get(difference.uuid);
      await this.call('Editor', 'updateBlock', difference.uuid, text.replaceAll('[[', '').replaceAll(']]', '') || '-');
      await this.call('Editor', 'updateBlock', difference.uuid, text);
      this.count('links recorded');
    }
    // Types first: the plugin writes its initial values when a type is assigned.
    const typeUuid = key => this.contract.types.find(type => type.key === key).uuid;
    const typed = expected.nodes.filter(node => node.type && (missing.has(node.uuid) || of('page-missing').some(d => d.uuid === node.uuid)));
    const assign = [...typed.map(node => [node.uuid, node.type]), ...of('type-missing').filter(d => !missing.has(d.uuid)).map(d => [d.uuid, d.type])];
    for (const [uuid, type] of assign) { await this.call('Editor', 'addBlockTag', uuid, typeUuid(type)); this.count('types assigned'); }
    for (const difference of of('type-extra')) {
      if (missing.has(difference.uuid)) continue;
      await this.call('Editor', 'removeBlockTag', difference.uuid, typeUuid(difference.type));
      this.count('types removed');
    }
    if (assign.length) await pause(1500);
    const created = new Set([...missing, ...of('page-missing').map(difference => difference.uuid)]);
    for (const node of expected.nodes) {
      if (!created.has(node.uuid)) continue;
      for (const [key, value] of Object.entries(node.values)) await this.writeValue(node.uuid, key, value);
    }
    for (const difference of of('value')) if (!created.has(difference.uuid)) await this.writeValue(difference.uuid, difference.key, difference.value);
    for (const difference of of('value-extra')) {
      if (created.has(difference.uuid)) continue;
      await this.call('Editor', 'removeBlockProperty', difference.uuid, this.fields.get(difference.key).apiKey);
      this.count('values removed');
    }
    for (const difference of of('block-stale')) { await this.call('Editor', 'removeBlock', difference.uuid); this.count('stale blocks removed'); }
    for (const difference of of('page-stale')) { await this.call('Editor', 'deletePage', difference.title); this.count('stale pages removed'); }
  }
}

/**
 * Builds or updates the Demo graph and returns
 * `{graph, graphUuid, schema, passes, counts, pages, blocks, publications}`.
 * `beforeHost({source, expected})` runs after the source is read and before
 * Logseq starts; `afterBuild(host, report, {source, expected})` runs in the open
 * graph, and its result becomes `report.after`.
 * It throws if the source is faulty or if the graph still differs after the build.
 */
export async function buildGraph({ sourceDirectory = defaultSourceDirectory, log = () => {}, beforeHost, afterBuild } = {}) {
  const source = await loadSource(sourceDirectory);
  const expected = expectedGraph(source);
  // Whatever can stop the run without Logseq stops it here.
  if (beforeHost) await beforeHost({ source, expected });
  const checksums = new Map();
  for (const node of expected.nodes) if (node.asset && !checksums.has(node.asset))
    checksums.set(node.asset, sha256(await fs.readFile(path.join(sourceDirectory, 'assets', node.asset))));
  log(`Source: ${expected.nodes.filter(node => node.isPage).length} pages, ${expected.nodes.filter(node => !node.isPage).length} blocks.`);
  return withDemoGraph(source.name, async host => {
    const schema = await ensureSchema(host, log);
    const access = new GraphAccess(host, source);
    await access.syncStorage(expected.storageAssets);
    let differences, passes = 0;
    for (;;) {
      differences = compareGraph(expected, await access.read(expected), checksums);
      if (!differences.length || passes === MAX_PASSES) break;
      passes += 1;
      log(`Pass ${passes}: ${differences.length} difference${differences.length === 1 ? '' : 's'} to apply.`);
      await access.apply(expected, await access.read(expected), differences);
      await pause(800);
    }
    if (differences.length)
      throw new Error(`The Demo graph differs from its source after ${passes} passes:\n${differences.slice(0, 40).map(formatDifference).join('\n')}`);
    const report = {
      graph: host.graph, graphUuid: host.graphUuid, schema, passes, counts: access.counts,
      pages: expected.nodes.filter(node => node.isPage).length, blocks: expected.nodes.filter(node => !node.isPage).length,
      publications: expected.nodes.filter(node => node.type === 'publication').map(node => ({ uuid: node.uuid, title: node.text, isPage: node.isPage })),
    };
    if (afterBuild) report.after = await afterBuild(host, report, { source, expected });
    return report;
  }, { server: Boolean(afterBuild), name: 'demo-graph' });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const started = Date.now();
  try {
    const report = await buildGraph({ log: line => console.error(line) });
    const counts = Object.entries(report.counts).map(([name, count]) => `${count} ${name}`).join(', ') || 'nothing to change';
    console.log(`Demo graph "${report.graph.name}" at ${report.graph.path}`);
    console.log(`${report.pages} pages and ${report.blocks} blocks match the source after ${report.passes} pass${report.passes === 1 ? '' : 'es'} (${counts}) in ${Math.round((Date.now() - started) / 1000)} s.`);
  } catch (error) {
    console.error(error.problems ? error.message : error.stack ?? error.message);
    process.exit(1);
  }
}
