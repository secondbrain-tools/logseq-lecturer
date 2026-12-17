import {attr,entityId,entityIdent,referenceIds} from './model.js';
/** Native property disclosure is owned by Logseq, not Lecturer. Match structure
 * and icons, never translated Show/Collapse labels. Unknown/ambiguous markup
 * fails open: keep native rows usable instead of suppressing their only editor.
 */
export const NATIVE_TOGGLE='.hidden-properties-toggle-key,.bottom-property-hidden-toggle-btn';
const UP='.ti-chevron-up,.tabler-icon-chevron-up,.icon-tabler-chevron-up,.lucide-chevron-up,.icon-chevron-up,[data-icon="chevron-up"]';
const DOWN='.ti-chevron-down,.tabler-icon-chevron-down,.icon-tabler-chevron-down,.lucide-chevron-down,.icon-chevron-down,[data-icon="chevron-down"]';
const ICON_BUTTON='.ls-new-property .bottom-property-add-btn';
const PLUS='.ti-plus,.tabler-icon-plus,.icon-tabler-plus,.lucide-plus,.icon-plus,[data-icon="plus"]';
export function nativeToggle(target){
  const toggle=target?.closest?.(NATIVE_TOGGLE);if(toggle)return toggle;
  const iconButton=target?.closest?.(ICON_BUTTON);
  return iconButton?.querySelector(UP+','+DOWN)?iconButton:null;
}
export function nativeAddControl(control){
  // The same bottom-property-add-btn class is also used for icon-only disclosure.
  // Require its plus glyph, not a translated label or a generic button class.
  return control.matches?.('.ls-new-property')&&Boolean(control.querySelector('button.jtrigger,button.bottom-property-add-btn'))&&Boolean(control.querySelector(PLUS));
}
export function nativeDisclosure(host,hostSelector) {
  const owned=n=>n.closest(hostSelector)===host;
  const toggles=[...host.querySelectorAll(NATIVE_TOGGLE+','+ICON_BUTTON)].filter(n=>owned(n)&&nativeToggle(n)===n);
  if(!toggles.length)return undefined;
  let unknown=false;
  for(const toggle of toggles) {
    const expanded=toggle.getAttribute('aria-expanded');
    if(expanded==='true')return true;
    if(expanded==='false')continue;
    const data=toggle.getAttribute('data-state');
    if(data==='open')return true;
    if(data==='closed')continue;
    if(toggle.querySelector(UP))return true;
    if(toggle.querySelector(DOWN))continue;
    // Current full-width rows place the expanded properties panel directly
    // after the native toggle row, and remove it on collapse.
    const row=toggle.closest('.hidden-properties-toggle-row');
    if(row&&owned(row)) {
      const next=row.nextElementSibling;
      if(next?.matches('.properties-panel'))return true;
      if(next===null||next?.matches('.ls-new-property,.ls-property-add'))continue;
    }
    unknown=true;
  }
  return unknown?null:false;
}
export function nativeFieldsVisible({manual=false,disclosure=undefined,requested=false}={}) {
  return manual||disclosure===true||disclosure===null||disclosure===undefined&&requested;
}

/** Conservative scope check. No name/prefix matching: use actual definition
 * identities. Unknown properties/tags keep native entry points available.
 * Missing values on a foreign field or an inherited foreign field also count.
 */
/** Exact structural-tag exceptions are supplied by a fresh resolver. A listed
 * tag is not an opaque safe subtree: inherited fields and parents still count.
 * Without a resolved context this preserves the strict historical policy.
 */
export function assessLecturerOnlyNode(node, inv) {
  const reasons=[],structural=[];
  const add=(code,details={})=>reasons.push({code,...details});
  if(!node){add('node-unavailable');return {lecturerOnly:false,reasons};}
  if(!inv?.tags?.size||!inv?.properties){add('inventory-unavailable');return {lecturerOnly:false,reasons};}
  if(attr(node,'block/link'))add('linked-node');
  const tags=referenceIds(attr(node,'block/tags'));
  const managedTags=new Map([...inv.tags.values()].map(t=>[entityId(t),t]));
  const managedProperties=new Set([...inv.properties.values()].map(entityId));
  const managedIdents=new Set([...inv.properties.values()].map(entityIdent));
  const context=inv.structuralContext;
  const allowed=new Set(context?.idents??[]);
  for(const issue of context?.issues??[])add(issue.code);
  // An allowlisted built-in tag alone never turns an ordinary page into a
  // Lecturer-only node. At least one actual managed tag is still necessary.
  if(!tags.some(id=>managedTags.has(id)))add('no-recognized-tags');
  const visited=new Set();
  const visit=(id,ownerId)=>{
    if(visited.has(id))return;visited.add(id);
    let tag=managedTags.get(id),isStructural=false;
    if(!tag){
      const candidate=context?.entities?.get(id),ident=entityIdent(candidate);
      if(candidate&&entityId(candidate)===id&&allowed.has(ident)){
        tag=candidate;isStructural=true;
        structural.push({code:'allowed-structural-tag',entityId:id,ident,...(ownerId===undefined?{}:{ownerId})});
      }else{add(ownerId===undefined?'unmanaged-tag':'unmanaged-parent-tag',{entityId:id,...(ownerId===undefined?{}:{ownerId})});return;}
    }
    for(const key of ['logseq.property.class/properties','logseq.property.class/extends']){
      const value=attr(tag,key);
      // A malformed reference list must not be interpreted as an empty schema.
      const items=Array.isArray(value)?value:value==null?[]:[value];
      if(isStructural&&items.some(v=>!Number.isInteger(entityId(v))))add('structural-references-unknown',{entityId:id,attribute:key});
    }
    for(const propertyId of referenceIds(attr(tag,'logseq.property.class/properties')))
      if(!managedProperties.has(propertyId))add(isStructural?'structural-tag-property':'unmanaged-tag-property',{entityId:propertyId,ownerId:id});
    for(const parentId of referenceIds(attr(tag,'logseq.property.class/extends')))visit(parentId,id);
  };
  // Preserve direct-tag evidence before checking managed fields/parents.
  for(const id of tags)if(!managedTags.has(id))visit(id);
  for(const id of tags)if(managedTags.has(id))visit(id);
  for(const rawKey of Object.keys(node)){
    const key=rawKey.replace(/^:/,'');
    if(managedIdents.has(key))continue;
    if(key.includes('/')&&!key.startsWith('block/')&&!key.startsWith('db/'))add('unclassified-attribute',{attribute:key});
  }
  const result={lecturerOnly:reasons.length===0,reasons};
  if(context)result.structural={configured:[...allowed],recognized:structural};
  return result;
}
export function lecturerOnlyNode(node, inv) {return assessLecturerOnlyNode(node,inv).lecturerOnly;}
/** Reasons explain the existing global gate. Individual buttons also check
 * recognition, editing and focus. No translated label matching is introduced.
 */
export function assessNativeControls({enabled=true,lecturerOnly=false,manual=false,
    disclosure=undefined,requested=false,foreignRows=false}={}){
  const reasons=[];
  if(!enabled)reasons.push({code:'compaction-disabled'});
  if(!lecturerOnly)reasons.push({code:'not-lecturer-only'});
  if(foreignRows)reasons.push({code:'unrecognized-rows'});
  if(manual)reasons.push({code:'native-fields-requested'});
  if(disclosure===true)reasons.push({code:'native-expanded'});
  if(disclosure===null)reasons.push({code:'disclosure-unknown'});
  if(disclosure===undefined&&requested)reasons.push({code:'native-reveal-requested'});
  return {hide:reasons.length===0,reasons};
}
export function hideNativeControls({enabled=true, lecturerOnly=false, manual=false,
    disclosure=undefined, requested=false, foreignRows=false}={}) {
  return enabled && lecturerOnly && !foreignRows && !nativeFieldsVisible({manual,disclosure,requested});
}
