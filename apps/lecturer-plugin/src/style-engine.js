import { visibilityStyleValues } from './visibility.js';
import { attr, entityId, entityUuid, entityIdent, topologicalTags, UUID_RE } from './model.js';
import { decodePropertyValue, directTagIds, propertyReferenceIds } from './api.js';
import { outlineStyleSelectors } from './outline-host.js';

import { matches, validateCondition } from './conditions.js';
export { matches, validateCondition } from './conditions.js';
/** Deliberately not a raw CSS editor: declarations only, no remote URL loads. */
export function declarations(input = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('CSS declarations must be an object.');
  return Object.entries(input).map(([key, value]) => {
    if (!/^(--[a-zA-Z0-9_-]+|[a-z][a-z-]*)$/.test(key)) throw new Error(`Invalid CSS property: ${key}`);
    const s = String(value);
    if (/[;{}<>@\\]/.test(s) || /(?:url|expression|image|image-set|-webkit-image-set|src)\s*\(/i.test(s)) throw new Error(`Unsafe CSS value for ${key}. Use a local declaration, not a selector or URL.`);
    return `${key}:${s}`;
  }).join(';');
}
export function validateStyles(styles, schema) {
  if (!styles || typeof styles.tags !== 'object') throw new Error('Styles need a tags object.');
  const tags = new Set(schema.tags.map(t => t.key)), props = new Set(schema.properties.map(p => p.key));
  declarations(styles.defaults?.frame); declarations(styles.defaults?.labelStyle);
  for (const [key, rule] of Object.entries(styles.tags)) {
    if (!tags.has(key)) throw new Error(`Style references unknown tag key: ${key}`);
    if (rule.priority !== undefined && !Number.isFinite(rule.priority)) throw new Error(`Invalid style priority: ${key}`);
    declarations(rule.frame); declarations(rule.labelStyle);
    for (const v of rule.variants ?? []) { validateCondition(v.when, props); declarations(v.frame); declarations(v.labelStyle); }
  }
  for(const [key,rule] of Object.entries(styles.visibility??{})) {
    if(!['show','presentation','document','hidden'].includes(key))throw new Error(`Unknown visibility style: ${key}`);
    declarations(rule.frame);
    if(rule.suffix!==undefined && typeof rule.suffix!=='string')throw new Error('Visibility suffix must be text.');
  }
  for(const [category,rules]of Object.entries(styles.appearance??{})){
    const field=category==='views'?'view':category==='tones'?'tone':null;
    if(!field)throw new Error('Unknown appearance category.');
    const keys=new Set(schema.properties.find(p=>p.key===field)?.choices?.map(c=>c.key));
    for(const [key,rule]of Object.entries(rules)){if(!keys.has(key))throw new Error(`Unknown appearance value: ${key}`);declarations(rule.frame);declarations(rule.labelStyle);}
  }
  return styles;
}
export function computeVisual(keys, values, schema, styles) {
  values=visibilityStyleValues(values);
  const selected = new Set(keys), byKey = new Map(schema.tags.map(t => [t.key,t]));
  function addParents(k) { const t = byKey.get(k); if (!t) return; for (const p of t.parents) if (!selected.has(p)) { selected.add(p); addParents(p); } }
  for (const k of [...selected]) addParents(k);
  // Kahn ordering: parent-before-child always wins; priority orders ready siblings.
  const pending = new Map(topologicalTags(schema.tags).filter(t => selected.has(t.key)).map(t => [t.key,t]));
  const ordered = [];
  while (pending.size) {
    const next = [...pending.values()].filter(t => t.parents.every(p => !pending.has(p))).sort((a,b) => (styles.tags[a.key]?.priority ?? 0) - (styles.tags[b.key]?.priority ?? 0))[0];
    if (!next) throw new Error('Cyclic style inheritance.');
    pending.delete(next.key); if (styles.tags[next.key]) ordered.push(next);
  }
  const result = { frame: { ...styles.defaults?.frame }, labelStyle: { ...styles.defaults?.labelStyle }, label: false };
  const apply = rule => {
    Object.assign(result.frame, rule.frame); Object.assign(result.labelStyle, rule.labelStyle);
    if (Object.hasOwn(rule, 'label')) result.label = rule.label;
  };
  for (const t of ordered) {
    const rule = styles.tags[t.key]; apply(rule);
    for (const variant of rule.variants ?? []) if (matches(variant.when, values)) apply(variant);
  }
  if(selected.has('block')&&!selected.has('output-note')){
    const view=styles.appearance?.views?.[values.view];if(view)apply(view);
    const tone=styles.appearance?.tones?.[values.tone];if(tone){apply(tone);if(tone.suffix)result.label=[result.label,tone.suffix].filter(Boolean).join(' / ');}
  }
  const decoration=styles.visibility?.[values.visibility];
  if(decoration && ordered.length) {
    Object.assign(result.frame,decoration.frame);
    if(decoration.suffix)result.label=[result.label,decoration.suffix].filter(Boolean).join(' / ');
  }
  return ordered.length ? result : null;
}
export function cssString(text) { return '"' + String(text).replace(/[\x00-\x1f\x7f"\\<>]/g, c => '\\' + c.charCodeAt(0).toString(16) + ' ') + '"'; }
/** UUID selectors avoid depending on tag-label markup or CSS :has(). */
export function compileCss(nodes, schema, styles, { showLabels = true } = {}) {
  validateStyles(styles, schema);
  const groups = new Map();
  for (const node of [...nodes].sort((a,b) => a.uuid.localeCompare(b.uuid))) {
    if (!UUID_RE.test(node.uuid)) throw new Error('Invalid UUID in style data.');
    const visual = computeVisual(node.tagKeys, node.values, schema, styles);
    if (!visual) continue;
    const signature = JSON.stringify(visual);
    if (!groups.has(signature)) groups.set(signature, { visual, selectors: [] });
    groups.get(signature).selectors.push(...outlineStyleSelectors(node.uuid));
  }
  const css = ['/* Lecturer editor-only decorations. No content is rewritten. */'];
  for (const { visual, selectors } of groups.values()) {
    const label=showLabels&&visual.label;
    // The inline header and the CSS-only fallback share the same configured
    // label. Set explicit empty values so nested blocks never inherit a title.
    // Native selection and navigation highlights own the background while
    // active. Keep the frame, but let Logseq's theme supply its highlight.
    const background = {}, frame = {};
    for (const [key,value] of Object.entries(visual.frame)) {
      (key === 'background' || key.startsWith('background-') ? background : frame)[key] = value;
    }
    css.push(`${selectors.join(',\n')}{${declarations(frame)};--ll-outline-label:${label?cssString(label):'none'};--ll-outline-label-display:${label?'inline':'none'}}`);
    if(Object.keys(background).length)css.push(`${selectors.map(s => s + ':not(.selected):not(.block-highlight)').join(',\n')}{${declarations(background)}}`);
    if(label){
      css.push(`${selectors.map(s => s + '::before').join(',\n')}{content:${cssString(label)};${declarations(visual.labelStyle)}}`);
      css.push(`${selectors.map(s => s + ' > .ll-outline-controls > .ll-topline > .ll-type-label').join(',\n')}{${declarations(visual.labelStyle)};margin-bottom:0}`);
    }
  }
  return css.join('\n');
}
export function tagKeyClosure(tagIds, known, edges) {
  const parents = new Map();
  for (const [c,p] of edges) { if (!parents.has(c)) parents.set(c, []); parents.get(c).push(p); }
  const result = new Set(), seen = new Set();
  function visit(id) { if (seen.has(id)) return; seen.add(id); if (known.has(id)) result.add(known.get(id)); for (const p of parents.get(id) ?? []) visit(p); }
  for (const id of tagIds) visit(id);
  return [...result];
}
// Include both legacy visibility axes because visibilityStyleValues can
// derive either representation. Custom variants may nest all/any conditions.
export function styleProperties(schema, styles) {
  const keys = new Set(['visibility','presentation_visibility','document_visibility','view','tone']);
  function visit(condition) {
    if (condition.property) keys.add(condition.property);
    for (const child of condition.all ?? condition.any ?? []) visit(child);
  }
  for (const rule of Object.values(styles.tags)) {
    for (const variant of rule.variants ?? []) visit(variant.when);
  }
  return schema.properties.filter(property => keys.has(property.key));
}

export class StyleController {
  constructor(sdk, gateway, schema, styles, getRuntime, settings, onStatus = () => {}, { isBusy = () => false } = {}) {
    Object.assign(this, { sdk, gateway, schema, styles, getRuntime, settings, onStatus, isBusy });
    this.initialSchedule = true; this.timer = null; this.running = false; this.again = false; this.generation = 0; this.disposed = false; this.lastCss = null; this.cssGraph = null; this.lastError = null;
  }
  inject(css) {
    if (css !== this.lastCss) { this.sdk.provideStyle({ key: 'lecturer-authoring', style: css }); this.lastCss = css; }
  }
  clear() { this.projection = null; this.cssGraph = null; this.inject('/* Lecturer decorations disabled. */'); }
  // Invalidate pending work, not the visible decoration. Same-graph refreshes
  // replace CSS only after the complete new stylesheet is ready.
  invalidate() {
    this.generation++;
    if (!this.settings().enableStyles) this.clear();
    this.schedule();
  }
  // A graph boundary is different: never carry graph A's CSS into graph B.
  reset() { this.generation++; this.lastError = null; this.clear(); this.schedule(); }
  dataChanged(scope) {
    if (!this.settings().enableStyles || this.disposed) return;
    const previous = this.projection;
    // A cold projection can span several keystrokes. Keep that read alive,
    // but recheck membership before committing it if a row lost its tag.
    if (!previous && scope?.plain && (this.timer || this.running)) {
      if (this.running) {
        for (const id of scope.ids) this.duringRead.add(id);
        if (this.duringRead.size > 1000) { this.duringRead.clear(); this.invalidate(); }
      }
      return;
    }
    if (!scope || !previous || [...scope.ids].some(id => previous.refs.has(id))) {
      this.invalidate();
      return;
    }
    // A formerly tagged row can now be an ordinary paragraph. Never skip
    // removal on the strength of the new shape alone.
    if (scope.plain && scope.rows.every(row => !previous.rows.has(row.uuid) && !previous.ids.has(row.id))) return;
    this.generation++;
    for (const row of scope.rows) {
      if (scope.tagged?.has(row.uuid) || previous.rows.has(row.uuid) || previous.ids.has(row.id)) previous.pending.add(row.uuid);
    }
    this.schedule(true);
  }
  schedule(scoped = false) {
    if (!scoped) this.projection = null;
    if (this.disposed || this.timer) return;
    // First paint need not wait for the edit-throttling interval. Later
    // graph-wide updates remain throttled while typing.
    const delay=this.initialSchedule?0:650;this.initialSchedule=false;
    this.timer = setTimeout(() => { this.timer = null; void this.refresh(); }, delay);
  }
  async refresh() {
    if (this.disposed) return;
    if (this.running) { this.again = true; return; }
    if (!this.settings().enableStyles) { this.clear(); return; }
    // Authoring defaults/type synchronization uses the same lock as the
    // installer. Ordinary keystrokes can hold it. Busy is NOT disabled.
    if (this.isBusy()) { this.schedule(true); return; }
    this.running = true; const generation = this.generation;
    this.duringRead = new Set();
    try {
      const graph = await this.gateway.graphToken();
      if (this.cssGraph && this.cssGraph !== graph) this.clear();
      const previous = this.projection;
      if (previous?.pending.size && previous.pending.size <= 100) {
        const changed = await this.gateway.blocks([...previous.pending], {attributes:previous.attributes});
        if (generation !== this.generation || this.disposed) return;
        // Only a complete, identical projected read can cancel the full pass.
        if (changed.length === previous.pending.size && new Set(changed.map(entityUuid)).size === changed.length && changed.every(row =>
            previous.pending.has(entityUuid(row)) && previous.rows.get(entityUuid(row)) === JSON.stringify(row))) {
          if (graph === await this.gateway.graphToken() && generation === this.generation && !this.disposed) {
            previous.pending.clear();
            return;
          }
        }
      }
      const runtime = await this.getRuntime();
      const known = new Map([...runtime.tags].map(([key, e]) => [entityId(e), key]));
      if (!known.size) {
        if (graph === await this.gateway.graphToken() && generation === this.generation && !this.disposed) {
          this.clear();
          this.lastError = null;
          this.projection = {rows:new Map(),ids:new Set(),refs:new Set(),pending:new Set(),attributes:[]};
          this.onStatus('Install the schema to enable tag styles.');
        }
        return;
      }
      const edges = await this.gateway.parentEdges();
      const candidates = [...new Set([...known.keys(), ...edges.flat()])].filter(id => tagKeyClosure([id], known, edges).length);
      // Only what the styles decode: no titles or contents of the tagged blocks.
      const fields = styleProperties(this.schema, this.styles)
        .filter(p => runtime.properties.has(p.key))
        .map(p => [p, entityIdent(runtime.properties.get(p.key))]);
      const attributes = ['block/uuid', 'block/tags', ...fields.map(([,ident]) => ident)];
      const raw = await this.gateway.taggedNodes(candidates, { attributes });
      const choicesById = new Map();
      for (const [p] of fields) for (const c of p.choices ?? []) {
        const entity = runtime.choices.get(c.uuid); if (entity) choicesById.set(entityId(entity), c);
      }
      const refs = new Set();
      for (const node of raw) for (const [p,ident] of fields) {
        const value = attr(node, ident);
        for (const id of propertyReferenceIds(value,p)) if (!choicesById.has(id)) refs.add(id);
      }
      if (generation !== this.generation || this.disposed) return;
      const referenced = new Map((await this.gateway.pullMany([...refs])).map(n => [entityId(n), n]));
      const nodes = raw.filter(n => entityUuid(n)).map(n => ({
        uuid: entityUuid(n), tagKeys: tagKeyClosure(directTagIds(n), known, edges),
        values: Object.fromEntries(fields.map(([p,ident]) =>
          [p.key, decodePropertyValue(attr(n, ident), p, choicesById, referenced)]))
      }));
      const css = compileCss(nodes, this.schema, this.styles, this.settings());
      if (graph === await this.gateway.graphToken() && generation === this.generation && !this.disposed) {
        if (!this.settings().enableStyles) { this.clear(); return; }
        if (this.isBusy()) { this.again = true; return; }
        if (raw.some(row => this.duringRead.has(entityId(row))) || [...refs].some(id => this.duringRead.has(id))) {
          this.again = true;
          return;
        }
        this.inject(css); this.cssGraph = graph; this.lastError = null;
        this.projection = {attributes, refs, pending:new Set(), ids:new Set(raw.map(entityId)),
          rows:new Map(raw.map(row => [entityUuid(row),JSON.stringify(row)]))};
        this.onStatus(`Decorating ${nodes.length} Lecturer node(s).`);
      }
    } catch (error) {
      if (!this.disposed && generation === this.generation) {
        // A failed read is not a successful empty result. Keep the last working
        // CSS on this graph; reset()/dispose()/disable still clear immediately.
        this.projection = null;
        this.onStatus(`Style refresh failed${this.cssGraph ? '; keeping previous decorations' : ''}: ${error.message}`);
        if (this.lastError !== error.message) console.error('[Lecturer styles]', error);
        this.lastError = error.message;
      }
    } finally {
      this.duringRead = null;
      this.running = false; if (this.again && !this.disposed) { this.again = false; this.schedule(true); }
    }
  }
  dispose() { this.disposed = true; this.generation++; clearTimeout(this.timer); this.clear(); }
}
