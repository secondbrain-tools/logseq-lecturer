import { validateCondition } from './conditions.js';
import { sha1 } from './sha1.js';
export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const URL_NAMESPACE = '6ba7b811-9dad-11d1-80b4-00c04fd430c8';

/** UUID v5 for stable schema identities; no secure-context/WebCrypto dependency. */
export async function uuidV5(name, namespace) {
  if (!UUID_RE.test(namespace)) throw new Error('Invalid UUID namespace.');
  const bytes = Uint8Array.from(namespace.replaceAll('-', '').match(/../g), h => parseInt(h, 16));
  const text = new TextEncoder().encode(name);
  const input = new Uint8Array(bytes.length + text.length);
  input.set(bytes); input.set(text, bytes.length);
  const hash = sha1(input).slice(0, 16);
  hash[6] = (hash[6] & 15) | 80; hash[8] = (hash[8] & 63) | 128;
  const s = [...hash].map(x => x.toString(16).padStart(2, '0')).join('');
  return `${s.slice(0,8)}-${s.slice(8,12)}-${s.slice(12,16)}-${s.slice(16,20)}-${s.slice(20)}`;
}
/**
 * Native identity of a plugin namespace: plugin ID (which the host uses to
 * namespace owned definitions), API-key prefix, deterministic UUID namespace
 * for tags and choices, and the default tag title prefix.
 */
export function nativeIdentity({ pluginId, keyPrefix, uuidNamespace, defaultTagPrefix }) {
  let namespacePromise;
  return Object.freeze({
    pluginId, keyPrefix, uuidNamespace, defaultTagPrefix,
    propertyIdent: apiKey => `plugin.property.${pluginId}/${apiKey}`,
    classNamespace: `plugin.class.${pluginId}/`,
    async identity(key) {
      namespacePromise ??= uuidV5(uuidNamespace, URL_NAMESPACE);
      return uuidV5(key, await namespacePromise);
    },
  });
}
export const LECTURER_IDENTITY = nativeIdentity({
  pluginId: 'logseq-lecturer', keyPrefix: 'logseq_lecturer_',
  uuidNamespace: 'urn:logseq-lecturer:schema', defaultTagPrefix: 'll.',
});
export const PLUGIN_ID = LECTURER_IDENTITY.pluginId;
export const KEY_PREFIX = LECTURER_IDENTITY.keyPrefix;
export const DEFAULT_TAG_PREFIX = LECTURER_IDENTITY.defaultTagPrefix;
export const identity = key => LECTURER_IDENTITY.identity(key);
export function normalizePrefix(input) {
  const value = String(input ?? '').trim().replace(/\.$/, '');
  if (!/^[a-z][a-z0-9_-]{0,31}$/.test(value)) throw new Error('Use 1-32 lowercase letters, digits, _ or -, starting with a letter (for example ll.).');
  return `${value}.`;
}
export function attr(entity, key) {
  if (!entity || typeof entity !== 'object') return undefined;
  const k = key.replace(/^:/, '');
  for (const alias of [k, `:${k}`, k.split('/').at(-1)]) {
    if (Object.hasOwn(entity, alias)) return entity[alias];
  }
  return undefined;
}
export const entityId = e => typeof e === 'number' ? e : attr(e, 'db/id');
export const entityUuid = e => attr(e, 'block/uuid');
export const entityTitle = e => attr(e, 'block/title') ?? e?.originalName ?? e?.name ?? '';
/** The property title an author chose, or '' while the property still carries the key that the
 * host assigns as the title of a new property. That creation default is not a label. */
export const authoredTitle = (spec, entity) => {
  const title = String(entityTitle(entity)), text = title.trim().toLowerCase();
  return text && ![spec?.apiKey, KEY_PREFIX + spec?.key, spec?.key].some(key => key && String(key).toLowerCase() === text) ? title : '';
};
export const entityIdent = e => String(attr(e, 'db/ident') ?? '').replace(/^:/, '');
export function referenceIds(value) {
  return (Array.isArray(value) ? value : value == null ? [] : [value]).map(entityId).filter(Number.isInteger);
}
export function keyword(value) { return String(value ?? '').replace(/^:/, ''); }
export function propertyType(e) { return keyword(attr(e, 'logseq.property/type') ?? e?.type); }
export function propertyCardinality(e) {
  const value = attr(e, 'db/cardinality') ?? e?.schema?.cardinality;
  return value == null ? null : keyword(value).split('/').at(-1);
}
export function assertOwned(entity, kind) {
  const expected = `plugin.${kind}.${PLUGIN_ID}/`;
  if (!entityIdent(entity).startsWith(expected)) throw new Error(`Refusing to change an entity not owned by ${PLUGIN_ID}: ${entityTitle(entity)} (${entityIdent(entity) || 'no ident'}). Python/API-created schema requires an explicit migration.`);
}
export function topologicalTags(tags) {
  const map = new Map(tags.map(t => [t.key, t])), done = new Set(), active = new Set(), out = [];
  function visit(key) {
    if (done.has(key)) return;
    if (active.has(key)) throw new Error(`Tag inheritance cycle at ${key}.`);
    const tag = map.get(key); if (!tag) throw new Error(`Unknown parent tag: ${key}.`);
    active.add(key); for (const parent of tag.parents ?? []) visit(parent);
    active.delete(key); done.add(key); out.push(tag);
  }
  for (const tag of tags) visit(tag.key);
  return out;
}
export function validateSchema(schema) {
  if (!schema || !Number.isInteger(schema.version) || !Array.isArray(schema.tags) || !Array.isArray(schema.properties)) throw new Error('Schema needs version, tags[], and properties[].');
  const tagKeys = new Set(), names = new Set(), propertyKeys = new Set();
  for (const tag of schema.tags) {
    if (!/^[a-z][a-z0-9-]*$/.test(tag.key) || tagKeys.has(tag.key)) throw new Error(`Invalid or duplicate tag key: ${tag.key}`);
    if (!/^[A-Za-z][A-Za-z0-9_.-]*$/.test(tag.name) || names.has(tag.name.toLowerCase())) throw new Error(`Invalid or duplicate tag name: ${tag.name}`);
    if (!Array.isArray(tag.parents) || !Array.isArray(tag.properties)) throw new Error(`Tag ${tag.key} needs parents[] and properties[].`);
    tagKeys.add(tag.key); names.add(tag.name.toLowerCase());
  }
  for (const p of schema.properties) {
    if (!/^[a-z][a-z0-9_]*$/.test(p.key) || propertyKeys.has(p.key)) throw new Error(`Invalid or duplicate property key: ${p.key}`);
    propertyKeys.add(p.key);
    if (!['default','number','node','date','checkbox','url'].includes(p.type)) throw new Error(`Unsupported datatype: ${p.type}`);
    if (!['one','many'].includes(p.cardinality)) throw new Error(`Invalid cardinality: ${p.key}`);
    if (typeof p.label !== 'string' || !p.label.trim()) throw new Error(`Property ${p.key} needs a label.`);
    if (p.choices) {
      if (p.type !== 'default' || !Array.isArray(p.choices) || !p.choices.length) throw new Error(`Choices currently require a non-empty text choice list: ${p.key}`);
      const ids = new Set(), labels = new Set();
      for (const c of p.choices) {
        if (!/^[a-z0-9][a-z0-9-]*$/.test(c.key) || ids.has(c.key) || !c.label || labels.has(c.label.toLowerCase())) throw new Error(`Invalid or duplicate choice in ${p.key}`);
        ids.add(c.key); labels.add(c.label.toLowerCase());
        if(c.kinds&&(!Array.isArray(c.kinds)||c.kinds.some(k=>!['content','table'].includes(k))))throw new Error(`Invalid choice context: ${p.key}`);
      }
    }
    if (p.nodeTags && (p.type !== 'node' || p.nodeTags.some(k => !tagKeys.has(k)))) throw new Error(`Invalid nodeTags for ${p.key}`);
  }
  for (const tag of schema.tags) {
    for (const key of tag.properties) if (!propertyKeys.has(key)) throw new Error(`Unknown property ${key} on ${tag.key}`);
    for (const key of tag.contexts ?? []) if (!tagKeys.has(key)) throw new Error(`Unknown context ${key}`);
  }
  for (const p of schema.properties) {
    if (p.ui?.showWhen) validateCondition(p.ui.showWhen, propertyKeys);
    for(const c of p.choices??[])if(c.when)validateCondition(c.when,propertyKeys);
    if(p.ui?.content&&(!Array.isArray(p.ui.content)||p.ui.content.some(k=>!schema.authoring?.contentKinds?.includes(k))))throw new Error(`Unknown content kind: ${p.key}`);
    if(p.export&&(!['shared','presentation','document'].includes(p.export.target)||typeof p.export.path!=='string'||!Array.isArray(p.export.legacy)))throw new Error(`Invalid export contract: ${p.key}`);
    if (p.ui?.hideWhenEmpty !== undefined && typeof p.ui.hideWhenEmpty !== 'boolean') throw new Error(`hideWhenEmpty must be boolean: ${p.key}`);
  }
  for (const p of schema.properties) if(p.nativeDefaultChoice!==undefined && (p.cardinality!=='one'||!p.choices?.some(c=>c.key===p.nativeDefaultChoice)))throw new Error(`Invalid native default choice: ${p.key}`);
  for (const tag of schema.tags) for(const [key,value] of Object.entries(tag.defaults??{})) {
    const p=schema.properties.find(p=>p.key===key);
    if(!p||!inheritedPropertyKeys(schema,[tag.key]).includes(key))throw new Error(`Default on ${tag.key} refers to an unavailable property: ${key}`);
    const values=Array.isArray(value)?value:[value];
    if(p.cardinality==='one'&&Array.isArray(value))throw new Error(`Multiple default values for single property: ${key}`);
    if(!p.choices||values.some(v=>!p.choices.some(c=>c.key===v)))throw new Error(`Invalid default choice: ${key}`);
  }
  const selectors = new Set();
  for (const selector of schema.selectors ?? []) {
    if (!/^[a-z][a-z0-9-]*$/.test(selector.key) || selectors.has(selector.key) || !tagKeys.has(selector.parentTag) || selector.selection !== 'single' || selector.source !== 'actual-tags') throw new Error(`Invalid tag selector: ${selector.key}`);
    if(selector.nativeProperty&&!propertyKeys.has(selector.nativeProperty))throw new Error('Unknown native selector property.');
    selectors.add(selector.key);
  }
  for (const item of schema.retiredAssociations ?? []) if (!tagKeys.has(item.tag) || !Array.isArray(item.properties) || item.properties.some(k => !propertyKeys.has(k))) throw new Error('Invalid retired association.');
  const presetKeys=new Set();
  for(const preset of schema.presets??[]){
    if(presetKeys.has(preset.key)||!preset.label||!Array.isArray(preset.types)||!preset.values)throw new Error('Invalid authoring preset.');
    presetKeys.add(preset.key);
    for(const type of preset.types){if(!tagKeys.has(type))throw new Error(`Unknown preset type: ${type}`);const allowed=inheritedPropertyKeys(schema,[type]);
      for(const [key,value]of Object.entries(preset.values)){const p=schema.properties.find(p=>p.key===key);if(!p||!allowed.includes(key)||p.choices&&!p.choices.some(c=>c.key===value))throw new Error(`Invalid preset field: ${key}`);}
    }
  }
  topologicalTags(schema.tags);
  return schema;
}
export async function resolveSchema(schema, native = LECTURER_IDENTITY) {
  validateSchema(schema);
  const tags = await Promise.all(topologicalTags(schema.tags).map(async t => ({ ...t, uuid: await native.identity(`tag:${t.key}`) })));
  const properties = await Promise.all(schema.properties.map(async p => ({ ...p, apiKey: native.keyPrefix + p.key,
    choices: p.choices ? await Promise.all(p.choices.map(async c => ({ ...c, uuid: await native.identity(`choice:${p.key}:${c.key}`) }))) : undefined
  })));
  return { ...schema, tags, properties };
}
export function inheritedPropertyKeys(schema, tagKeys) {
  const selected = new Set(tagKeys), result = new Set();
  const byKey = new Map(schema.tags.map(t => [t.key, t]));
  function visit(key) { const t = byKey.get(key); if (!t) return; for (const parent of t.parents) visit(parent); for (const p of t.properties) result.add(p); }
  for (const key of selected) visit(key);
  return [...result];
}
export function mergeSnapshots(old, current) {
  const merge = (a = [], b = []) => [...new Map([...a, ...b].map(x => [x.key, x])).values()];
  return { version: current.version, tags: merge(old?.tags, current.tags), properties: merge(old?.properties, current.properties).map(p => {
    const prev = old?.properties?.find(x => x.key === p.key);
    return { ...p, choices: merge(prev?.choices, p.choices) };
  }) };
}
