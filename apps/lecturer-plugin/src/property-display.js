/** Friendly property titles and native hide-empty metadata; never re-key data. */
import { assertOwned, attr, entityId, entityUuid, entityIdent, entityTitle, propertyType, propertyCardinality } from './model.js';
export const HIDE_EMPTY = 'logseq.property/hide-empty-value';
export function labelDecision(spec, entity, previous, allProperties) {
  if (!entity) return {action:'new',title:spec.label};
  const current = entityTitle(entity);
  if (current === spec.label) return {action:'none',title:current};
  const normalized = x => String(x).trim().toLowerCase();
  if (![spec.apiKey,spec.key,previous,...(spec.previousLabels??[])].filter(Boolean).some(s => normalized(s) === normalized(current))) return {action:'preserve',title:current};
  const collision = allProperties.find(p => entityUuid(p) !== entityUuid(entity) && normalized(entityTitle(p)) === normalized(spec.label));
  if (collision) return {action:'conflict',title:current,collision:entityUuid(collision)};
  return {action:'rename',title:spec.label,from:current};
}
export function emptyVisibilityDecision(spec, entity, previous, {hideEmptyFields=false,newProperty=false}={}) {
  const desired = hideEmptyFields ? true : spec.ui?.hideWhenEmpty;
  if (typeof desired !== 'boolean') return {action:'none'};
  const current = attr(entity,HIDE_EMPTY);
  if (current === desired) return {action:'none',value:desired};
  if (hideEmptyFields || newProperty || current === undefined || (previous !== undefined && current === previous)) return {action:'set',value:desired};
  return {action:'preserve',value:current};
}
/** `catalogue` may be the caller's current list of all properties; it saves reading the list per property. */
export async function renameProperty(gateway, sdk, entity, title, { catalogue = null } = {}) {
  const uuid = entityUuid(entity), before = await gateway.byUuid(uuid);
  if (!before || entityIdent(before) !== entityIdent(entity)) throw new Error('Property identity changed before rename.');
  assertOwned(before,'property');
  const all = catalogue ?? await gateway.allProperties();
  if (all.some(p => entityUuid(p) !== uuid && entityTitle(p).trim().toLowerCase() === title.trim().toLowerCase())) throw new Error(`Property label collision: ${title}. No rename attempted.`);
  await sdk.Editor.updateBlock(uuid,title);
  const after = await gateway.byUuid(uuid);
  if (!after || entityId(after) !== entityId(before) || entityIdent(after) !== entityIdent(before) || entityTitle(after) !== title || propertyType(after) !== propertyType(before) || propertyCardinality(after) !== propertyCardinality(before)) throw new Error(`Property rename verification failed: ${title}. Inspect this UUID before retrying: ${uuid}`);
  return after;
}
/** `fresh` says that `entity` was read back after the caller's last write to it. */
export async function setHideEmpty(gateway,sdk,entity,value,{ fresh = false } = {}) {
  const before = fresh ? entity : await gateway.byUuid(entityUuid(entity));
  if (!before || entityIdent(before) !== entityIdent(entity)) throw new Error('Property identity changed before UI configuration.');
  assertOwned(before,'property');
  if (attr(before,HIDE_EMPTY) === value) return before;
  await sdk.Editor.upsertBlockProperty(entityUuid(before),HIDE_EMPTY,value,{reset:true,entityId:false});
  const after = await gateway.byUuid(entityUuid(before));
  if (!after || attr(after,HIDE_EMPTY) !== value || entityIdent(after) !== entityIdent(before)) throw new Error(`Native hide-empty setting did not persist for ${entityTitle(entity)}.`);
  return after;
}
