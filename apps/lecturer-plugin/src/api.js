import { countHostCalls, isGraph } from './graph-check.js';
import { isoDate } from './publication-metadata.js';
import { renameProperty, setHideEmpty, HIDE_EMPTY } from './property-display.js';
/** All Logseq / DB serialization assumptions live in this adapter. */
import { ChoiceRegistration } from './choices.js';
import { TagPropertyCompatibility } from './tag-properties.js';
import { contextualError } from './errors.js';
import { withTimeout, retryRead } from './async.js';
import { attr, entityId, entityUuid, entityIdent, UUID_RE, referenceIds, PLUGIN_ID } from './model.js';

const SCHEMA_QUERY_TIMEOUT_MS = 30_000;
// Pauses before repeating a timed-out read-only request during schema setup.
// Large DB graphs can stay busy for tens of seconds after each schema write.
const SETUP_READ_RETRY_DELAYS_MS = [5_000, 10_000, 20_000];

function idLiteral(id) { if (!Number.isInteger(id) || id < 0) throw new Error('Expected a database entity ID.'); return String(id); }
function identLiteral(ident) {
  const s = String(ident).replace(/^:/, '');
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.?+-]+$/.test(s)) throw new Error(`Unsafe or unknown property ident: ${ident}`);
  return `:${s}`;
}

async function queryRows(gateway, query, inputs, readOptions) {
  // All queries explicitly declare $. Logseq supplies that database itself.
  if (!/:in\s+\$(?:\s|\])/.test(query)) throw new Error(`Lecturer query must declare :in $ before execution.
Query: ${query}`);
  try {
    const result = await gateway.read('DB.datascriptQuery', () => gateway.sdk.DB.datascriptQuery(query, ...inputs), readOptions ?? gateway.queryReadOptions);
    if (!Array.isArray(result)) throw new Error('Database query returned an unsupported result; operation stopped.');
    return result;
  } catch (error) {
    throw contextualError(`Lecturer database query failed.
Query: ${query}
Explicit query arguments (${inputs.length}): ${JSON.stringify(inputs)}`, error);
  }
}

export class LogseqGateway {
  constructor(sdk, { readTimeoutMs = 8000, onDiagnostic = () => {}, schemaSetup = false, readRetryDelaysMs = schemaSetup ? SETUP_READ_RETRY_DELAYS_MS : [] } = {}) {
    this.hostCalls = 0; this.confirmed = null; this.confirmedAt = -1;
    this.sdk = countHostCalls(sdk, () => { this.hostCalls++; }); sdk = this.sdk; this.readTimeoutMs = readTimeoutMs; this.readRetryDelaysMs = readRetryDelaysMs;
    this.onDiagnostic = onDiagnostic;
    this.queryReadOptions = schemaSetup ? {
      timeoutMs: SCHEMA_QUERY_TIMEOUT_MS,
      pendingMessage: 'Still waiting for Logseq to finish a schema database query.'
    } : undefined;
    this.tagProperties = new TagPropertyCompatibility(this, sdk, onDiagnostic);
    this.choiceRegistration = new ChoiceRegistration(this, sdk, onDiagnostic);
  }
  /** Bounded read. The setup gateway repeats a timed-out request after a
   * pause; callers pass only read-only functions, so no write is repeated. */
  async read(label, fn, { timeoutMs = this.readTimeoutMs, pendingMessage } = {}) {
    try {
      return await retryRead(async () => {
        const pendingTimer = pendingMessage ? setTimeout(() => this.onDiagnostic(pendingMessage), this.readTimeoutMs) : undefined;
        try { return await withTimeout(fn, timeoutMs, label); }
        finally { clearTimeout(pendingTimer); }
      }, {
        delaysMs: this.readRetryDelaysMs,
        onRetry: ({ check, total, delayMs }) => this.onDiagnostic(`${label} timed out while Logseq is busy. Repeating this read-only request in ${delayMs / 1000} s (attempt ${check} of ${total}).`)
      });
    } catch (error) { throw contextualError(`Read failed: ${label}`, error); }
  }
  async graphToken() {
    const graph = await this.read('App.getCurrentGraph', () => this.sdk.App.getCurrentGraph());
    if (!graph) throw new Error('Open a graph first.');
    const key = graph.url || graph.path;
    if (!key) throw new Error('Logseq did not return an unambiguous graph URL/path. No writes were attempted.');
    return key;
  }
  /** The current graph, asked only if this gateway called the host since the last confirmation. */
  async confirmedGraph() {
    if (this.confirmed && this.confirmedAt === this.hostCalls) return this.confirmed;
    const token = await this.graphToken();
    this.confirmed = token; this.confirmedAt = this.hostCalls;
    return token;
  }
  async confirmGraph(token) {
    if (await this.confirmedGraph() === token) return true;
    this.confirmed = null; return false;
  }
  async requireDb() {
    if (!await this.read('App.checkCurrentIsDbGraph', () => this.sdk.App.checkCurrentIsDbGraph())) throw new Error('Lecturer requires a DB graph, not a Markdown/file graph.');
    return this.graphToken();
  }
  rows(query, ...inputs) {
    return queryRows(this, query, inputs);
  }
  async checkQueryContract() {
    const rows = await this.rows('[:find ?value :in $ :where [(identity 1) ?value]]');
    if (rows.length !== 1 || rows[0]?.[0] !== 1) throw new Error('Read-only database query check returned an unexpected result. No writes were attempted.');
  }
  async pull(id, readOptions) {
    return (await queryRows(this, `[:find (pull ?e [*]) :in $ :where [(identity ${idLiteral(id)}) ?e]]`, [], readOptions))[0]?.[0] ?? null;
  }
  async byUuid(uuid) {
    if (!UUID_RE.test(uuid)) throw new Error('Invalid entity UUID.');
    return (await this.rows(`[:find (pull ?e [*]) :in $ :where [?e :block/uuid #uuid "${uuid}"]]`))[0]?.[0] ?? null;
  }
  /** Native type joins preserve getTag/getProperty semantics. Complete pulls
   * include renamed labels, defaults and inherited field definitions. */
  async schemaDefinitions(tagUuids,propertyKeys){
    for(const uuid of tagUuids)if(!UUID_RE.test(uuid))throw new Error('Invalid schema tag UUID.');
    const idents=propertyKeys.map(key=>identLiteral(`plugin.property.${PLUGIN_ID}/${key}`));
    const [tags,properties]=await Promise.all([
      tagUuids.length?this.rows('[:find (pull ?e [*]) :in $ [?uuid ...] :where [?e :block/uuid ?uuid] [?e :block/tags ?type] [?type :db/ident :logseq.class/Tag]]','['+tagUuids.map(uuid=>`#uuid "${uuid}"`).join(' ')+']'):[],
      idents.length?this.rows('[:find (pull ?e [*]) :in $ [?ident ...] :where [?e :db/ident ?ident]]','['+idents.join(' ')+']'):[]
    ]);
    return {tags:tags.map(r=>r[0]),properties:properties.map(r=>r[0])};
  }
  async choicesForProperties(ids){
    if(!ids.length)return [];
    return (await this.rows('[:find (pull ?c [*]) :in $ [?property ...] :where [?c :block/closed-value-property ?property]]','['+ids.map(idLiteral).join(' ')+']')).map(r=>r[0]);
  }
  async allTags() {
    const tags = await this.read('Editor.getAllTags', () => this.sdk.Editor.getAllTags());
    if (!Array.isArray(tags)) throw new Error('This Logseq build did not return DB tags. Check the desktop DB API version.');
    return tags;
  }
  async tag(uuid) { return this.read(`Editor.getTag(${uuid})`, () => this.sdk.Editor.getTag(uuid)); }
  async property(key, pullOptions) {
    // Schema read-back right after a write can exceed the default read budget;
    // the host lookup and the pull share the caller's extended options.
    const p = await this.read(`Editor.getProperty(${key})`, () => this.sdk.Editor.getProperty(key), pullOptions);
    return p ? { ...p, ...await this.pull(entityId(p), pullOptions) } : null;
  }
  async choices(property) {
    return (await this.rows(`[:find (pull ?c [*]) :in $ :where [?c :block/closed-value-property ${idLiteral(entityId(property))}]]`)).map(r => r[0]);
  }
  async allProperties() {
    const result = await this.read('Editor.getAllProperties', () => this.sdk.Editor.getAllProperties());
    if (!Array.isArray(result)) throw new Error('Property catalogue unavailable; cannot safely check label collisions.');
    return result;
  }
  async renameProperty(entity,title,options) { return renameProperty(this,this.sdk,entity,title,options); }
  async setHideEmpty(entity,value,options) { return setHideEmpty(this,this.sdk,entity,value,options); }
  /** Caller validates a fresh bounded batch and holds a graph session. */
  async writeHideEmpty(entity,value) {
    if(!UUID_RE.test(entityUuid(entity)??'')||!entityIdent(entity)?.startsWith(`plugin.property.${PLUGIN_ID}/`))throw new Error('Invalid managed property identity.');
    return this.sdk.Editor.upsertBlockProperty(entityUuid(entity),HIDE_EMPTY,value,{reset:true,entityId:false});
  }
  async setDefinitionReference(entity,key,id) {
    return this.sdk.Editor.upsertBlockProperty(entityUuid(entity),key,id,{reset:true,entityId:true});
  }
  async clearDefinitionReference(entity,key) {
    return this.sdk.Editor.removeBlockProperty(entityUuid(entity),key);
  }
  async setDateValue(uuid,property,input,session) {
    await session?.check();
    if(!input)return this.setValue(uuid,property,null);
    const iso=isoDate(input);
    const journal=await this.sdk.Editor.createJournalPage(iso);
    if(!journal||!Number.isInteger(entityId(journal)))throw new Error('Logseq did not resolve the selected date to a journal node.');
    await session?.check();
    const raw=await this.pull(entityId(journal));
    if(String(attr(raw,'block/journal-day'))!==iso.replaceAll('-',''))throw new Error('The host resolved a different calendar date; date value was not written.');
    await session?.check();
    await this.setValue(uuid,property,entityId(journal),{entityId:true});
    await session?.check();
    const result=await this.block(uuid);
    if(!referenceIds(attr(result,entityIdent(property))).includes(entityId(journal)))throw new Error('Lecture date read-back failed.');
  }
  async nodesWithProperties(properties) {
    const idents = properties.map(entityIdent).filter(Boolean);
    if (!idents.length) return [];
    return (await this.rows('[:find (pull ?e [*]) :in $ [?a ...] :where [?e ?a _]]', `[${idents.map(identLiteral).join(' ')}]`)).map(r => r[0]);
  }
  async createTag(name, uuid) { return this.sdk.Editor.createTag(name, { uuid }); }
  async createProperty(p) {
    // Plugin-owned property definitions cannot carry :public? on DB 2.0.2.
    // The host accepts that obsolete option here but later rejects the graph
    // during full native validation/import. Native reads do not require it.
    await this.sdk.Editor.upsertProperty(p.apiKey, { type: p.type, cardinality: p.cardinality, hide: false }, { name: p.apiKey });
    const property = p.label ? `${p.label} [${p.apiKey}]` : p.apiKey;
    // Timed-out reads repeat inside read(); here only a property that the
    // host does not report yet is checked again. The write is never retried.
    const notVisible = new Error(`Logseq does not report property ${property} yet.`);
    try {
      return await retryRead(async () => {
        const created = await this.property(p.apiKey, {
          timeoutMs: SCHEMA_QUERY_TIMEOUT_MS,
          pendingMessage: `Still waiting for Logseq to verify property ${property}.`
        });
        if (!created) throw notVisible;
        return created;
      }, {
        delaysMs: this.readRetryDelaysMs,
        retryable: error => error === notVisible,
        onRetry: ({ check, total, delayMs }) => this.onDiagnostic(`Logseq does not report property ${property} yet. Checking again in ${delayMs / 1000} s (check ${check} of ${total}); the write is not repeated.`)
      });
    } catch (error) {
      throw contextualError(`Could not verify property ${property}. The write was acknowledged and the property may already exist. Run Preview changes before retrying.`, error);
    }
  }
  async createChoice(property, choice) {
    const c = await this.sdk.Editor.insertBlock(entityUuid(property), choice.label, { sibling: false, end: true, customUUID: choice.uuid });
    if (!c || entityUuid(c) !== choice.uuid) throw new Error(`Failed to create choice ${choice.label}.`);
    return c;
  }
  async registerChoices(property, choices, spec) { return this.choiceRegistration.register(property, choices, spec); }
  async restrictNodeTags(property, tags) { return this.sdk.Editor.setPropertyNodeTags(entityUuid(property), tags.map(entityId)); }
  async renameTag(tag, title) { return this.sdk.Editor.updateBlock(entityUuid(tag), title); }
  async addParent(tag, parent) { return this.sdk.Editor.addTagExtends(entityUuid(tag), entityUuid(parent)); }
  async removeParent(tag, parent) { return this.sdk.Editor.removeTagExtends(entityUuid(tag), entityUuid(parent)); }
  async addTagProperty(tag, property, options) { return this.tagProperties.change(tag, property, true, options); }
  async addTagProperties(tag, properties, options) { return this.tagProperties.attach(tag, properties, options); }
  async removeTagProperty(tag, property) { return this.tagProperties.change(tag, property, false); }
  async removeChoice(choice) { return this.sdk.Editor.removeBlock(entityUuid(choice)); }
  async removeProperty(property) { return this.sdk.Editor.removeProperty(property.apiKey); }
  // The DB host resolves UUID strings in deletePage; no ambiguous title lookup.
  async removeTag(tag) { return this.sdk.Editor.deletePage(entityUuid(tag)); }
  async addBlockTag(uuid, tag) { return this.sdk.Editor.addBlockTag(uuid, entityUuid(tag)); }
  async removeBlockTag(uuid, tag) { return this.sdk.Editor.removeBlockTag(uuid, entityUuid(tag)); }
  async currentPageUuid() { return entityUuid(await this.read('Editor.getCurrentPage', () => this.sdk.Editor.getCurrentPage())); }
  async browserChildren(parent) {
    const rows=await this.rows(`[:find (pull ?c [*]) :in $ :where [?c :block/parent ${idLiteral(entityId(parent))}]]`);
    return rows.map(([node])=>node).sort((a,b)=>attr(a,'block/order')<attr(b,'block/order')?-1:1);
  }
  async appendBrowserPane(parent,title) {
    return this.sdk.Editor.insertBlock(parent,title,{sibling:false,end:true});
  }
  async block(uuid) { return this.byUuid(uuid); }
  async blocks(uuids, {attributes=null} = {}) {
    const pattern=attributes?'['+['db/id',...attributes].map(identLiteral).join(' ')+']':'[*]';
    const unique=[...new Set(uuids)];
    for(const uuid of unique)if(!UUID_RE.test(uuid))throw new Error('Invalid entity UUID.');
    const result=[];
    for(let i=0;i<unique.length;i+=100){
      const input='['+unique.slice(i,i+100).map(uuid=>`#uuid "${uuid}"`).join(' ')+']';
      result.push(...(await this.rows(`[:find (pull ?e ${pattern}) :in $ [?uuid ...] :where [?e :block/uuid ?uuid]]`,input)).map(r=>r[0]));
    }
    return result;
  }
  async setValue(uuid, property, value, { entityId: asEntityId = false } = {}) {
    if (value === null) return this.sdk.Editor.removeBlockProperty(uuid, property.apiKey);
    return this.sdk.Editor.upsertBlockProperty(uuid, property.apiKey, value, { reset: true, entityId: asEntityId });
  }
  /** All read-only deletion blockers. Unknown numeric references are conservative blockers. */
  async usage(entities, properties) {
    const ids = entities.map(entityId).filter(Number.isInteger);
    if (!ids.length) return { incoming: [], values: [], children: [] };
    const idInput = `[${ids.map(idLiteral).join(' ')}]`;
    const incoming = await this.referenceRows(await this.rows('[:find ?e ?a ?v :in $ [?v ...] :where [?e ?a ?v]]', idInput));
    const children = await this.rows('[:find ?c ?p :in $ [?p ...] :where (or [?c :block/parent ?p] [?c :block/page ?p])]', idInput);
    const propIdents = properties.map(entityIdent).filter(Boolean);
    const values = propIdents.length ? await this.rows('[:find ?e ?a ?v :in $ [?a ...] :where [?e ?a ?v]]', `[${propIdents.map(identLiteral).join(' ')}]`) : [];
    return { incoming, values, children };
  }
  /**
   * The rows of an `[?e ?a ?v]` match by entity ID whose value is a reference.
   * The match also returns plain numbers that equal an entity ID, such as an
   * image width or a number value. The host pulls a reference as an entity and
   * a scalar as a plain value. A row whose source or attribute cannot be read
   * back is kept, so that an unknown shape still counts as a use.
   */
  async referenceRows(rows) {
    const sources = [...new Set(rows.map(row => row[0]).filter(Number.isInteger))];
    const pulled = new Map((await this.pullMany(sources)).map(entity => [entityId(entity), entity]));
    return rows.filter(([source, attrName]) => {
      const value = attr(pulled.get(source), String(attrName));
      const members = Array.isArray(value) ? value : [value];
      return value == null || !members.length || members.some(member => member !== null && typeof member === 'object');
    });
  }
  async parentEdges() { return this.rows('[:find ?child ?parent :in $ :where [?child :logseq.property.class/extends ?parent]]'); }
  /** Every block with one of the tags. `attributes` limits the pull to these attributes and `db/id`;
   * without it every attribute is pulled. */
  async taggedNodes(tagIds, { attributes = null } = {}) {
    if (!tagIds.length) return [];
    const pattern = attributes ? '[' + ['db/id', ...attributes].map(identLiteral).join(' ') + ']' : '[*]';
    const rows = await this.rows(`[:find (pull ?b ${pattern}) :in $ [?tag ...] :where [?b :block/tags ?tag]]`, `[${tagIds.map(idLiteral).join(' ')}]`);
    return rows.map(r => r[0]);
  }
  async pullMany(ids) {
    if (!ids.length) return [];
    return (await this.rows('[:find (pull ?e [*]) :in $ [?e ...] :where [?e :block/uuid]]', `[${ids.map(idLiteral).join(' ')}]`)).map(r => r[0]);
  }
}

/** Stops on a graph switch. The host SDK does not offer a multi-call transaction. */
export class GraphSession {
  constructor(gateway, token, epoch, currentEpoch) { Object.assign(this, { gateway, token, epoch, currentEpoch }); }
  async check() {
    if (this.epoch !== this.currentEpoch() || !await isGraph(this.gateway, this.token)) throw new Error('Graph changed. Operation stopped; earlier completed steps may remain. Return to the original graph and run Preview.');
  }
  async write(fn) { await this.check(); const result = await fn(); await this.check(); return result; }
}

/** Scalar numbers/booleans remain literals; DB value nodes are explicit objects.
 * Text, choice, node and date fields also support bare reference IDs. */
export function propertyReferenceIds(raw, property) {
  const values=Array.isArray(raw)?raw:raw==null?[]:[raw];
  return referenceIds(['default','node','date','url'].includes(property.type)
    ?values:values.filter(value=>value&&typeof value==='object'));
}

/** Resolve only the fields present in the stored entity. No outline/profile cascade. */
export function decodePropertyValue(raw, property, choicesById, referenced = new Map()) {
  if (raw == null) return undefined;
  const one = value => {
    const id = typeof value === 'object' ? entityId(value) : (['default','node','url','date'].includes(property.type) && Number.isInteger(value) ? value : null);
    if (entityIdent(value)==='logseq.property/empty-placeholder' || (id!=null&&entityIdent(referenced.get(id))==='logseq.property/empty-placeholder')) return undefined;
    if (id != null) {
      const known = choicesById.get(id);
      if (known) return known.key;
      const node = referenced.get(id) ?? (typeof value === 'object' ? value : undefined);
      if(property.type==='date'&&attr(node,'block/journal-day')!=null)return isoDate(attr(node,'block/journal-day'));
      return attr(node, 'logseq.property/value') ?? attr(node, 'block/title') ?? entityUuid(node) ?? id;
    }
    if (typeof value === 'object') return attr(value, 'logseq.property/value') ?? attr(value, 'block/value') ?? attr(value, 'block/title');
    if (property.choices && typeof value === 'string') return property.choices.find(c => c.key === value || c.label.toLowerCase() === value.toLowerCase())?.key ?? value;
    return value;
  };
  const values = (Array.isArray(raw) ? raw.map(one) : [one(raw)]).filter(v=>v!==undefined);
  return property.cardinality === 'many' ? values : values[0];
}
export function directTagIds(node) { return referenceIds(attr(node, 'block/tags')); }
