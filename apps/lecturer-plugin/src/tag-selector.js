/** A selector is derived from actual tags; no redundant Block type property. */
import { attr, entityId, entityUuid, referenceIds } from './model.js';
export function familyTags(schema,selector) {
  const found=new Set([selector.parentTag]);
  let changed=true;
  while(changed) {changed=false; for(const t of schema.tags) if(!found.has(t.key)&&t.parents.some(p=>found.has(p))) {found.add(t.key);changed=true;} }
  return schema.tags.filter(t=>found.has(t.key) && (t.key===selector.parentTag ? selector.includeParent : !t.abstract));
}
export function familyState(node,schema,selector,inv) {
  const ids=new Set(referenceIds(attr(node,'block/tags'))), family=familyTags(schema,selector);
  const applied=family.filter(t=>ids.has(entityId(inv.tags.get(t.key))));
  const byKey=new Map(schema.tags.map(t=>[t.key,t]));
  function extendsType(child,parent,seen=new Set()) {if(seen.has(child))return false;seen.add(child);return (byKey.get(child)?.parents??[]).some(k=>k===parent || extendsType(k,parent,seen));}
  const specific=applied.filter(t=>!applied.some(other=>other.key!==t.key && extendsType(other.key,t.key)));
  return {family,applied,key:specific.length>1?'__conflict':specific[0]?.key??applied[0]?.key??'',conflict:specific.length>1};
}
export async function switchTagFamily(gateway,session,nodeUuid,schema,selector,targetKey,inv) {
  await session.check();
  const node=await gateway.block(nodeUuid);
  if(!node)throw new Error('Selected node no longer exists.');
  const state=familyState(node,schema,selector,inv);
  if(!state.family.some(t=>t.key===targetKey))throw new Error('Unknown type in this selector.');
  const target=inv.tags.get(targetKey);
  if(!target)throw new Error('Install this tag before selecting its type.');
  const stored=Object.fromEntries([...inv.properties.values()].map(p=>[String(attr(p,'db/ident')??p.ident).replace(/^:/,''),null]).map(([key])=>[key,attr(node,key)]).filter(([,v])=>v!==undefined));
  const ids=referenceIds(attr(node,'block/tags')), knownIds=new Set(state.family.map(t=>entityId(inv.tags.get(t.key))));
  const parent=entityId(inv.tags.get(selector.parentTag)), edges=await gateway.parentEdges();
  function descendant(id,seen=new Set()) {if(id===parent)return true;if(seen.has(id))return false;seen.add(id);return edges.filter(([c])=>c===id).some(([,p])=>descendant(p,seen));}
  if(ids.some(id=>!knownIds.has(id)&&descendant(id)))throw new Error('An external subtype belongs to this family. Lecturer will not remove it automatically; resolve that tag before switching type.');
  // Add and read back before removing anything. A partial failure retains data
  // and appears as multiple tags on the next render, never an invisible type.
  if(!ids.includes(entityId(target)))await session.write(()=>gateway.addBlockTag(nodeUuid,target));
  if(!referenceIds(attr(await gateway.block(nodeUuid),'block/tags')).includes(entityId(target)))throw new Error('New type tag was not stored; previous type retained.');
  for(const t of state.applied)if(t.key!==targetKey)await session.write(()=>gateway.removeBlockTag(nodeUuid,inv.tags.get(t.key)));
  const after=await gateway.block(nodeUuid), finalIds=referenceIds(attr(after,'block/tags'));
  if(familyState(after,schema,selector,inv).key!==targetKey || state.applied.some(t=>t.key!==targetKey&&finalIds.includes(entityId(inv.tags.get(t.key)))) || ids.some(id=>!knownIds.has(id)&&!finalIds.includes(id)))throw new Error('Type-switch verification failed. Inspect actual tags; stored property values were not deleted.');
  const valueKey=v=>Array.isArray(v)?JSON.stringify(v.map(x=>JSON.stringify(x)).sort()):JSON.stringify(v);
  for(const [key,value] of Object.entries(stored)) if(valueKey(attr(after,key))!==valueKey(value))throw new Error(`Stored field changed during type switch: ${key}. Inspect the node; no automatic data deletion was requested.`);
  await session.check(); return after;
}
