/** Read-only snapshots for DB builds that send blocks with an empty txData.
 * Only tags and the native type request are compared. An edit to a title or a
 * cleared property is NOT evidence that start values should be applied again.
 */
import { attr, entityId, entityUuid, entityIdent, referenceIds } from './model.js';
export function authoringSnapshot(node, inv) {
  const id=entityId(node), uuid=entityUuid(node);
  if(!Number.isInteger(id)||!uuid)return null;
  const property=inv.properties.get('block_type');
  return {id,uuid,tags:[...new Set(referenceIds(attr(node,'block/tags')))].sort((a,b)=>a-b),
    type:property?[...new Set(referenceIds(attr(node,entityIdent(property))))].sort((a,b)=>a-b):[]};
}
export function snapshotEdit(before,after) {
  if(!after)return null;
  // A recycled numeric ID is a different node, not a continuation of the old one.
  if(before?.uuid!==after.uuid)before=null;
  const oldTags=before?.tags??[], oldType=before?.type??[];
  const tags=JSON.stringify(oldTags)!==JSON.stringify(after.tags);
  const type=JSON.stringify(oldType)!==JSON.stringify(after.type);
  return {id:after.id,tags,type,addedTags:after.tags.filter(id=>!oldTags.includes(id))};
}
export function changedSnapshotIds(event) {
  if(Array.isArray(event?.txData)&&event.txData.length)return [];
  return [...new Set((Array.isArray(event?.blocks)?event.blocks:[]).map(entityId).filter(Number.isInteger))];
}
