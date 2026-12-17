/** Initialize authoring defaults only on explicit requests or newly added tags. */
import {attr,entityId,entityUuid,entityIdent,referenceIds,assertOwned} from './model.js';
import {decodePropertyValue,propertyReferenceIds} from './api.js';
import {resolvedDefaults,validateDefaultValue} from './default-settings.js';
import {firstSlideContext} from './structure-context.js';
export const DEFAULT_CHOICE='logseq.property/default-value';
export function choiceEntity(spec,key,inv) {
  const definition=spec.choices?.find(c=>c.key===key),entity=definition&&inv.choices.get(definition.uuid);
  if(!entity||!Number.isInteger(entityId(entity)))throw new Error(`Choice is not installed: ${spec.label} / ${key}. Run Install / update first.`);
  return entity;
}
export function rawIsAbsent(value) {return value===undefined||value===null||entityIdent(value)==='logseq.property/empty-placeholder'||Array.isArray(value)&&value.every(rawIsAbsent);}
export async function initializeDefaults(gateway,session,uuid,schema,inv,tagKeys,progress=()=>{},{overrides={}}={}) {
  const planned=resolvedDefaults(schema,tagKeys,overrides);
  if(tagKeys.includes('slide')&&!planned.has('slide_type')){
    await session.check();const node=await gateway.block(uuid);
    if(node&&(await firstSlideContext(node,inv,gateway,{edges:await gateway.parentEdges(),authoredOnly:true})).firstSlide===true)planned.set('slide_type',{value:'title',explicit:false});
  }
  for(const [key,entry]of planned)validateDefaultValue(schema.properties.find(p=>p.key===key),entry.value);
  const changes=[];
  for(const [key,entry] of planned) {
    const configured=entry.value;if(configured===null)continue;
    await session.check();const node=await gateway.block(uuid),property=inv.properties.get(key),spec=schema.properties.find(p=>p.key===key);
    if(!node||!property)throw new Error(`Default initialization needs installed property ${key}.`);
    const raw=attr(node,entityIdent(property));
    const ids=propertyReferenceIds(raw,spec);
    const referenced=ids.length?await gateway.pullMany(ids):[];
    const empty=rawIsAbsent(raw)||(referenced.length>0&&referenced.length===ids.length&&referenced.every(e=>entityIdent(e)==='logseq.property/empty-placeholder'));
    if(!empty)continue;
    // Preserve legacy labels/dates even if Date source has never been set.
    let value=configured;
    if(key==='date_mode') {
      const legacy=inv.properties.get('date_label'),fixed=inv.properties.get('publication_date');
      if(legacy&&!rawIsAbsent(attr(node,entityIdent(legacy))))value='custom';
      else if(fixed&&!rawIsAbsent(attr(node,entityIdent(fixed))))value='fixed';
    }
    if(spec.choices) {
      let ids=(Array.isArray(value)?value:[value]).map(k=>entityId(choiceEntity(spec,k,inv)));
      // Explicit graph preferences are authoritative for a MISSING value. For
      // source defaults, preserve a custom native Structure default as before.
      if(spec.nativeDefaultChoice&&!entry.explicit&&!(key==='date_mode'&&value!==configured)){
        const definition=await gateway.byUuid(entityUuid(property)),native=referenceIds(attr(definition,DEFAULT_CHOICE));
        if(native.length===1)ids=native;
      }
      await session.write(()=>gateway.setValue(uuid,property,spec.cardinality==='many'?ids:ids[0],{entityId:true}));
      const stored=referenceIds(attr(await gateway.block(uuid),entityIdent(property))).sort((a,b)=>a-b);
      if(JSON.stringify(stored)!==JSON.stringify([...ids].sort((a,b)=>a-b)))throw new Error(`Default read-back failed: ${key}. No other values were replaced.`);
    } else if(spec.type==='date') {
      await session.check();await gateway.setDateValue(uuid,property,value,session);await session.check();
    } else {
      await session.write(()=>gateway.setValue(uuid,property,value,{entityId:false}));
      const after=await gateway.block(uuid),rawAfter=attr(after,entityIdent(property));
      const idsAfter=propertyReferenceIds(rawAfter,spec);
      const refs=idsAfter.length?await gateway.pullMany(idsAfter):[];
      const stored=decodePropertyValue(rawAfter,spec,new Map(),new Map(refs.map(e=>[entityId(e),e])));
      if(stored!==value)throw new Error(`Default read-back failed: ${key}. No other values were replaced.`);
    }
    changes.push(key);progress(`Initialized missing ${spec.label} on ${uuid}.`);
  }
  return changes;
}
export async function configureNativeDefault(gateway,spec,property,inv,previous) {
  const desired=entityId(choiceEntity(spec,spec.nativeDefaultChoice,inv));
  const before=await gateway.byUuid(entityUuid(property));assertOwned(before,'property');
  const current=referenceIds(attr(before,DEFAULT_CHOICE))[0];
  if(current===desired)return {status:'unchanged',key:spec.nativeDefaultChoice};
  if(current!=null) {
    const old=spec.choices?.find(c=>c.key===previous),oldId=old?entityId(inv.choices.get(old.uuid)):null;
    if(oldId!==current)return {status:'preserved',message:`Preserved custom native default for ${spec.label}.`};
  }
  await gateway.setDefinitionReference(before,DEFAULT_CHOICE,desired);
  const after=await gateway.byUuid(entityUuid(property));
  if(entityId(after)!==entityId(before)||entityIdent(after)!==entityIdent(before)||referenceIds(attr(after,DEFAULT_CHOICE))[0]!==desired)throw new Error(`Native default read-back failed: ${spec.label}`);
  return {status:'set',key:spec.nativeDefaultChoice};
}
