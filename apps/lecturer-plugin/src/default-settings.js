/** Graph-scoped authoring preferences. These are initial values, not export
 * inheritance and not a backfill. Stable keys/choice keys only; never local IDs.
 */
import {inheritedPropertyKeys,topologicalTags,attr,entityId,entityIdent,entityUuid,referenceIds,assertOwned} from './model.js';
import {isoDate} from './publication-metadata.js';
import {validateAuthoringValue} from './authoring-contract.js';
export const DEFAULT_REFERENCE='logseq.property/default-value';
export function configurableDefault(p) {
  return p && !p.deprecated && p.key!=='block_type' && p.type!=='node' &&
    (Boolean(p.choices) || p.cardinality==='one' && ['default','number','checkbox','url','date'].includes(p.type));
}
export function validateDefaultValue(p,value) {
  if(value===null)return;
  validateAuthoringValue(p,value);
  if(!configurableDefault(p))throw new Error(`A start value is not supported for ${p?.label??'this field'}.`);
  if(p.choices) {
    const values=p.cardinality==='many'?value:[value];
    if(!Array.isArray(values)||!values.length||new Set(values).size!==values.length||values.some(k=>!p.choices.some(c=>c.key===k)))throw new Error(`Choose a valid start value for ${p.label}. Use No start value instead of an empty list.`);
  } else if(p.type==='number') {
    if(typeof value!=='number'||!Number.isFinite(value)||p.integer&&!Number.isInteger(value)||p.min!=null&&value<p.min||p.max!=null&&value>p.max)throw new Error(`Invalid numeric start value for ${p.label}.`);
  } else if(p.type==='checkbox') {
    if(typeof value!=='boolean')throw new Error(`Expected Yes or No for ${p.label}.`);
  } else {
    if(typeof value!=='string'||!value.trim())throw new Error(`Enter a nonempty start value for ${p.label}.`);
    if(p.type==='date')isoDate(value);
    if(p.type==='url'){let url;try{url=new URL(value);}catch{throw new Error(`Enter an absolute URL for ${p.label}.`);}if(!['http:','https:'].includes(url.protocol))throw new Error(`Use an http(s) URL for ${p.label}.`);}
  }
}
export function validateDefaultSettings(schema,input={}) {
  if(!input||typeof input!=='object'||Array.isArray(input))throw new Error('Start values must be an object keyed by tag.');
  const out={};
  for(const [key,fields] of Object.entries(input)) {
    const tag=schema.tags.find(t=>t.key===key);
    if(!tag||tag.abstract)throw new Error(`Unknown or abstract tag in start values: ${key}`);
    if(!fields||typeof fields!=='object'||Array.isArray(fields))throw new Error(`Start values for ${key} must be an object.`);
    const allowed=new Set(inheritedPropertyKeys(schema,[key]));out[key]={};
    for(const [name,value]of Object.entries(fields)) {
      const p=schema.properties.find(p=>p.key===name);
      if(!allowed.has(name)||!configurableDefault(p))throw new Error(`Property ${name} is not configurable on ${tag.name}.`);
      validateDefaultValue(p,value);out[key][name]=structuredClone(value);
    }
    if(!Object.keys(out[key]).length)delete out[key];
  }
  return out;
}
export function resolvedDefaults(schema,keys,overrides={}) {
  const prefs=validateDefaultSettings(schema,overrides),included=new Set();
  const byKey=new Map(schema.tags.map(t=>[t.key,t]));
  function add(key){if(included.has(key))return;const t=byKey.get(key);if(!t)return;included.add(key);for(const p of t.parents)add(p);}
  keys.forEach(add);const result=new Map();
  for(const t of topologicalTags(schema.tags))if(included.has(t.key)) {
    for(const [key,value]of Object.entries(t.defaults??{}))result.set(key,{value,explicit:false,tag:t.key});
    for(const [key,value]of Object.entries(prefs[t.key]??{}))result.set(key,{value,explicit:true,tag:t.key});
  }
  return result;
}
/** Only Structure currently has a native default. It must match an explicit
 * setting, because Logseq may materialize it BEFORE the plugin sees the tag.
 * An absent override means preserve Logseq's own user customization.
 */
export function nativeDefaultOverride(schema,settings,p) {
  const values=validateDefaultSettings(schema,settings);
  for(const tag of schema.tags)if(p.nativeDefaultChoice&&Object.hasOwn(values[tag.key]??{},p.key))return {explicit:true,value:values[tag.key][p.key]};
  return {explicit:false};
}
export async function setExplicitNativeDefault(gateway,session,property,spec,value,inv) {
  const before=await gateway.byUuid(entityUuid(property));assertOwned(before,'property');
  const original=referenceIds(attr(before,DEFAULT_REFERENCE));
  let desired=[];
  if(value!==null) {
    const choice=spec.choices.find(c=>c.key===value),node=choice&&inv.choices.get(choice.uuid);
    if(!node)throw new Error(`Install choices for ${spec.label} before saving its start value.`);
    desired=[entityId(node)];
  }
  if(JSON.stringify(original)!==JSON.stringify(desired)) {
    if(desired.length)await session.write(()=>gateway.setDefinitionReference(before,DEFAULT_REFERENCE,desired[0]));
    else await session.write(()=>gateway.clearDefinitionReference(before,DEFAULT_REFERENCE));
  }
  const after=await gateway.byUuid(entityUuid(before));
  if(entityId(after)!==entityId(before)||entityIdent(after)!==entityIdent(before)||JSON.stringify(referenceIds(attr(after,DEFAULT_REFERENCE)))!==JSON.stringify(desired))throw new Error(`Native start value read-back failed for ${spec.label}.`);
}
export class DefaultSettings {
  constructor({schema,gateway,installer,store,getRuntime,onMessage=()=>{}}){Object.assign(this,{schema,gateway,installer,store,getRuntime,onMessage});}
  get(token){return validateDefaultSettings(this.schema,this.store.get(token)?.authoringDefaults??{});}
  async save(token,settings){
    const validated=validateDefaultSettings(this.schema,settings);
    return this.installer.exclusive(async()=>{
      const session=await this.installer.session();if(session.token!==token)throw new Error('Graph changed. Reload Start values before saving.');
      const inv=await this.getRuntime(),old=this.get(token);
      // Validate every needed choice before any native definition is changed.
      const changes=[];
      for(const p of this.schema.properties.filter(p=>p.nativeDefaultChoice)) {
        const next=nativeDefaultOverride(this.schema,validated,p),previous=nativeDefaultOverride(this.schema,old,p);
        if(!next.explicit&&!previous.explicit)continue;
        const value=next.explicit?next.value:p.nativeDefaultChoice,property=inv.properties.get(p.key);
        if(!property)throw new Error(`Install ${p.label} before configuring start values.`);
        if(value!==null&&!inv.choices.has(p.choices.find(c=>c.key===value)?.uuid))throw new Error(`Install choices for ${p.label} first.`);
        changes.push({p,property,value});
      }
      // Explicit action: changes graph-native default metadata, NEVER existing
      // content values. If a later write fails the report names that partial step.
      for(const {p,property,value}of changes){this.onMessage(`Set native start value: ${p.label} -> ${value??'none'}`);await setExplicitNativeDefault(this.gateway,session,property,p,value,inv);}
      await session.check();await this.store.set(token,{...this.store.get(token),authoringDefaults:validated});
      this.onMessage('Start values saved for this graph. Existing content was not changed.');
      return validated;
    });
  }
}
