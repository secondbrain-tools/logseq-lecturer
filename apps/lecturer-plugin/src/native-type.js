/** Native property is an editable projection/command, not an export type. */
import {attr,entityId,entityIdent,entityUuid,referenceIds} from './model.js';
import {familyState,switchTagFamily} from './tag-selector.js';
import {choiceEntity,rawIsAbsent} from './authoring-defaults.js';
export function nativeTypeKey(node,schema,selector,inv) {
  const p=inv.properties.get(selector.nativeProperty),spec=schema.properties.find(p=>p.key===selector.nativeProperty);
  if(!p||!spec)throw new Error('Native Block type is not installed. Run Install / update.');
  const raw=attr(node,entityIdent(p)); if(rawIsAbsent(raw))return '';
  const id=referenceIds(raw)[0];
  const key=spec.choices.find(c=>entityId(inv.choices.get(c.uuid))===id)?.key;
  if(!key)throw new Error('Unknown Block type choice. No tags were changed.');
  return key;
}
export async function syncNativeType(gateway,session,uuid,schema,selector,inv,{direction='tags'}={}) {
  await session.check();let node=await gateway.block(uuid);if(!node)return;
  const property=inv.properties.get(selector.nativeProperty),spec=schema.properties.find(p=>p.key===selector.nativeProperty);
  if(!property)throw new Error('Install native Block type first.');
  const initial=familyState(node,schema,selector,inv);
  if(direction==='request') {
    const requested=nativeTypeKey(node,schema,selector,inv);
    if(requested) node=await switchTagFamily(gateway,session,uuid,schema,selector,requested,inv);
  }
  const state=familyState(node,schema,selector,inv);
  if(state.conflict)throw new Error('Multiple Block type tags: resolve the conflict in Lecturer. No type was selected automatically.');
  if(!state.key)return {status:'not-a-managed-block'};
  const choice=choiceEntity(spec,state.key,inv),id=entityId(choice);
  if(referenceIds(attr(node,entityIdent(property)))[0]!==id) {
    await session.write(()=>gateway.setValue(uuid,property,id,{entityId:true}));
    const after=await gateway.block(uuid);
    if(referenceIds(attr(after,entityIdent(property)))[0]!==id||familyState(after,schema,selector,inv).key!==state.key)throw new Error('Native Block type synchronization was not persisted.');
  }
  return {status:'synchronized',key:state.key};
}
/** Only explicit changed datoms trigger native controls. Unrecognized events do not guess. */
export function eventEdits(event) {
  const out=new Map();
  for(const d of event?.txData??[]) {
    const [id,a,v,,added]=Array.isArray(d)?d:[d.e,d.a,d.v,d.tx,d.added];
    if(!Number.isInteger(id)||typeof a!=='string')continue;
    const key=a.replace(/^:/,'');if(key!=='block/tags'&&!(key.startsWith('plugin.property.logseq-lecturer/')&&(key.endsWith('/logseq_lecturer_block_type')||key.endsWith('/logseq-lecturer-block-type'))))continue;
    const item=out.get(id)??{id,tags:false,type:false,addedTags:[],removedTags:[]};
    if(key==='block/tags'){
      item.tags=true;
      const tag=entityId(v);
      if(Number.isInteger(tag)&&added===true)item.addedTags.push(tag);
      if(Number.isInteger(tag)&&added===false)item.removedTags.push(tag);
    }else item.type=true;
    out.set(id,item);
  }
  return out;
}
