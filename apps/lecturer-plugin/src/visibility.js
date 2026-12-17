/** Visibility storage/migration. Only explicitly reviewed changes retract legacy data. */
import { attr, entityId, entityIdent, entityUuid } from './model.js';
import { decodePropertyValue } from './api.js';
export const LEGACY_VISIBILITY = ['presentation_visibility','document_visibility'];
export const VISIBILITIES = ['show','presentation','document','hidden'];
const rawKey = raw => raw == null ? null : typeof raw === 'object' ? (Array.isArray(raw) ? raw.map(rawKey) : entityId(raw) ?? raw) : raw;
export function visibilitySnapshot(node,schema,inv) {
  const raw = {}, values = {};
  for (const key of ['visibility',...LEGACY_VISIBILITY]) {
    const p = schema.properties.find(p=>p.key===key), installed = inv.properties.get(key);
    raw[key] = installed ? attr(node,entityIdent(installed)) ?? null : null;
    const choices = new Map((p?.choices ?? []).map(c=>[entityId(inv.choices.get(c.uuid)),c]));
    values[key] = p ? decodePropertyValue(raw[key],p,choices) : undefined;
  }
  return {uuid:entityUuid(node), raw, values, signature:JSON.stringify(Object.fromEntries(Object.entries(raw).map(([k,v])=>[k,rawKey(v)])))};
}
export function classifyVisibility(values) {
  const {visibility:current,presentation_visibility:p,document_visibility:d} = values;
  if (current != null) return {status:'existing',reason:'A unified Visibility value already exists; legacy data is left untouched.'};
  const inherit = v => v == null || v === 'inherit';
  if (inherit(p) && inherit(d)) return {status:'inherited',target:null,reason:'Both axes inherit; no local override is necessary.'};
  if (['show','hide'].includes(p) && ['show','hide'].includes(d)) return {status:'exact',target:p === 'show' ? d === 'show' ? 'show':'presentation' : d === 'show' ? 'document':'hidden'};
  return {status:'review',reason:'Mixed inherited/explicit or unrecognized legacy values cannot be converted losslessly.'};
}
/** Pure helper for the future exporter: ancestor exclusion gates the subtree. */
export function visibilityMask(value, inherited = {presentation:true,document:true}) {
  if (value == null) return {...inherited};
  if (!VISIBILITIES.includes(value)) throw new Error(`Unknown visibility: ${value}`);
  return {presentation:inherited.presentation && ['show','presentation'].includes(value), document:inherited.document && ['show','document'].includes(value)};
}
/** Backwards compatibility for saved style configs, NOT a write to graph data. */
export function visibilityStyleValues(values) {
  const copy = {...values};
  if (VISIBILITIES.includes(copy.visibility)) {
    copy.presentation_visibility = ['show','presentation'].includes(copy.visibility) ? 'show':'hide';
    copy.document_visibility = ['show','document'].includes(copy.visibility) ? 'show':'hide';
  } else if (copy.visibility == null) {
    const mapping = classifyVisibility(copy);
    if (mapping.status === 'exact') copy.visibility = mapping.target;
  }
  return copy;
}
export class VisibilityMigration {
  constructor(installer) { this.installer=installer; this.gateway=installer.gateway; this.schema=installer.schema; }
  async inspect() {
    return this.installer.exclusive(async()=>{
      const session=await this.installer.session(), inv=await this.installer.inventory();
      if (!inv.properties.has('visibility')) throw new Error('Install the updated schema before previewing Visibility migration.');
      const nodes=await this.gateway.nodesWithProperties(LEGACY_VISIBILITY.map(k=>inv.properties.get(k)).filter(Boolean));
      const seen=new Set(), records=[];
      for (const node of nodes) {
        const snapshot=visibilitySnapshot(node,this.schema,inv);
        if (!snapshot.uuid || seen.has(snapshot.uuid)) continue;
        seen.add(snapshot.uuid); records.push({...snapshot,...classifyVisibility(snapshot.values)});
      }
      await session.check();
      return {graph:session.token,createdAt:new Date().toISOString(),records,counts:records.reduce((r,x)=>(r[x.status]=(r[x.status]||0)+1,r),{})};
    });
  }
  async remember(session,snapshot,target) {
    const store=this.installer.store, state=store.get(session.token) ?? {};
    const record={...snapshot,target,recordedAt:new Date().toISOString()};
    await session.check();
    await store.set(session.token,{...state,visibilityBackups:[...(state.visibilityBackups ?? []),record]});
  }
  async commit(session,inv,snapshot,target,{removeLegacy=true}={}) {
    if (target!==null && !VISIBILITIES.includes(target)) throw new Error('Invalid Visibility choice.');
    await session.check();
    const before=await this.gateway.block(snapshot.uuid);
    if (!before || visibilitySnapshot(before,this.schema,inv).signature!==snapshot.signature) throw new Error(`Visibility changed since preview: ${snapshot.uuid}. Preview again; no write was attempted for this node.`);
    const property=inv.properties.get('visibility');
    if (!property) throw new Error('Unified Visibility is not installed.');
    const spec=this.schema.properties.find(p=>p.key==='visibility');
    const choice=target === null ? null : inv.choices.get(spec.choices.find(c=>c.key===target).uuid);
    if (target!==null && !choice) throw new Error(`Visibility choice is not installed: ${target}`);
    // Save raw old values before writes. Graph backup is still required: local
    // plugin settings do not constitute a transactional or synchronized backup.
    await this.remember(session,snapshot,target);
    await session.write(()=>this.gateway.setValue(snapshot.uuid,property,target===null?null:entityId(choice),{entityId:true}));
    let check=visibilitySnapshot(await this.gateway.block(snapshot.uuid),this.schema,inv);
    const intended=target??undefined;
    if (check.values.visibility!==intended) throw new Error(`Visibility write did not persist for ${snapshot.uuid}; legacy values have NOT been removed.`);
    if (removeLegacy) for (const key of LEGACY_VISIBILITY) {
      await session.check();
      check=visibilitySnapshot(await this.gateway.block(snapshot.uuid),this.schema,inv);
      if (check.values.visibility!==intended || JSON.stringify(rawKey(check.raw[key]))!==JSON.stringify(rawKey(snapshot.raw[key]))) throw new Error(`Concurrent Visibility change detected: ${snapshot.uuid}. Remaining legacy values were retained.`);
      if (check.raw[key]===null) continue;
      await session.write(()=>this.gateway.setValue(snapshot.uuid,inv.properties.get(key),null));
      if (visibilitySnapshot(await this.gateway.block(snapshot.uuid),this.schema,inv).raw[key]!==null) throw new Error(`Could not clear legacy field ${key}: ${snapshot.uuid}. Backup is retained.`);
    }
    return {uuid:snapshot.uuid,target};
  }
  async apply(preview) {
    return this.installer.exclusive(async()=>{
      const session=await this.installer.session();
      if (!preview || preview.graph!==session.token) throw new Error('Preview Visibility migration in this graph first.');
      const inv=await this.installer.inventory(), done=[];
      for (const record of preview.records) {
        // Do not trust a caller-modified target; recompute from the preview values.
        const mapping=classifyVisibility(record.values);
        if (!['exact','inherited'].includes(mapping.status)) continue;
        this.installer.progress(`Convert Visibility: ${record.uuid} -> ${mapping.target ?? 'Use parent setting'}`);
        done.push(await this.commit(session,inv,record,mapping.target));
      }
      await session.check(); return done;
    });
  }
}
