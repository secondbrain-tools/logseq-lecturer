import {resolveFormattingContext,contextualFieldKeys,formattingTypes} from './formatting-context.js';
/** A view model for both native-outline controls and the fixture. No DOM writes. */
import {attr,entityId,entityUuid,entityIdent,referenceIds,inheritedPropertyKeys,propertyType,propertyCardinality} from './model.js';
import {decodePropertyValue,directTagIds,propertyReferenceIds} from './api.js';
import {tagKeyClosure} from './style-engine.js';
import {orderedFields,fieldIsVisible,fieldIsRelevant} from './field-ui.js';
import {firstSlideContext} from './structure-context.js';
import {resolvedDateMode,isoDate} from './publication-metadata.js';
import {familyState,switchTagFamily} from './tag-selector.js';
import {syncNativeType,nativeTypeKey} from './native-type.js';
import {visibilitySnapshot} from './visibility.js';
import {choiceEntity,initializeDefaults} from './authoring-defaults.js';
import {withContentContext} from './content-context.js';
import {validateAuthoringValue} from './authoring-contract.js';
import {withoutRetiredValues} from './authoring-scope.js';
import {readArtifactList} from './artifact-list.js';

export async function appIdSuggestions(node,schema,inv,reads,edges) {
  const spec=schema.properties.find(property=>property.key==='apps');
  const apps=inv.properties.get('apps');
  if(!spec||!apps||!inv.tags.has('publication'))return [];
  const readApps=async owner=>{
    const raw=attr(owner,entityIdent(apps));
    const ids=propertyReferenceIds(raw,spec);
    const references=new Map((ids.length?await reads.pullMany(ids):[]).map(entity=>[entityId(entity),entity]));
    return readArtifactList(spec,decodePropertyValue(raw,spec,new Map(),references));
  };
  try {
    const seen=new Set();
    let owner=node;
    while(owner&&!formattingTypes(owner,inv,edges).includes('publication')){
      const id=entityId(owner);
      if(seen.has(id)||seen.size>=128||attr(owner,'block/link'))return [];
      seen.add(id);
      const parents=referenceIds(attr(owner,'block/parent')??attr(owner,'block/page'));
      if(parents.length!==1)return [];
      owner=await reads.pull(parents[0]);
      if(entityId(owner)!==parents[0])return [];
    }
    if(!owner)return [];
    const local=await readApps(owner);
    if(local.kind!=='inherit')return local.ids;
    const ref=inv.properties.get('design_profile');
    const profileIds=ref?referenceIds(attr(owner,entityIdent(ref))):[];
    if(profileIds.length!==1)return [];
    const profile=await reads.pull(profileIds[0]);
    if(entityId(profile)!==profileIds[0]||!formattingTypes(profile,inv,edges).includes('design-profile'))return [];
    return (await readApps(profile)).ids;
  } catch {
    return [];
  }
}

/** The types of the node directly above: a Logo belongs directly under a Design profile. */
export async function typeContext(node,inv,edges,gateway) {
  const parent=referenceIds(attr(node,'block/parent')??attr(node,'block/page'))[0];
  const owner=parent==null?null:await gateway.pull(parent);
  return owner?tagKeyClosure(directTagIds(owner),new Map([...inv.tags].map(([key,e])=>[entityId(e),key])),edges):[];
}

export async function browserContext(node,inv,edges,gateway) {
  const seen=new Set();
  const known=new Map([...inv.tags].map(([key,e])=>[entityId(e),key]));
  let direct;
  while(node){
    const id=referenceIds(attr(node,'block/parent'))[0];
    if(id==null||seen.has(id))break;
    seen.add(id);
    node=await gateway.pull(id);
    if(!node)throw Error('Browser parent unavailable. Refresh before editing.');
    const types=tagKeyClosure(directTagIds(node),known,edges);
    direct??=types;
    if(types.includes('browser'))return {$insideBrowser:true,$context:direct,$browserOwner:entityUuid(node)};
    if(!types.includes('group'))break;
  }
  return {$insideBrowser:false,$context:direct??[]};
}

export async function outlineModel(node,schema,inv,gateway,edges) {
  node=structuredClone(node);
  const known=new Map([...inv.tags].map(([key,e])=>[entityId(e),key]));
  const types=tagKeyClosure(directTagIds(node),known,edges);
  if(entityIdent(node))return null;
  const context=types.length?{kind:'tagged'}:await resolveFormattingContext(node,inv,edges,gateway);
  // A failed read is not an answer: callers must not keep it as "no controls" (todo.md P7).
  if(context.kind==='unavailable'){if(context.reason==='parent-read-failed')throw context.error;return null;}
  const background=types.some(t=>['slide-background','block-background'].includes(t));
  const tags=new Set(directTagIds(node));
  // slide-context-formatting: a link to a native asset block shows that asset, unless the asset
  // block has a Caption of its own; then the link is a figure reference (as in the app).
  const linked=new Set(referenceIds(attr(node,'block/refs')).filter(id=>!tags.has(id)));
  const refs=new Set(linked);
  for(const p of schema.properties)if(inv.properties.has(p.key))for(const id of propertyReferenceIds(attr(node,entityIdent(inv.properties.get(p.key))),p))refs.add(id);
  const referenced=new Map((await gateway.pullMany([...refs])).map(e=>[entityId(e),e]));
  const captions=schema.properties.filter(p=>p.export?.path==='figure.caption'&&inv.properties.has(p.key));
  const captioned=entity=>captions.some(p=>String(attr(entity,entityIdent(inv.properties.get(p.key)))??'').trim()!=='');
  const media=new Map([...referenced].filter(([id,entity])=>!linked.has(id)||background||!captioned(entity)));
  // Most children of a Slide are paragraphs. Resolve content and referenced
  // assets first, before decoding every field for an editor that cannot appear.
  const content=context.kind==='contextual'?withContentContext({},node,types,media):null;
  const contextual=content?contextualFieldKeys(schema,content):null;
  if(contextual && !contextual.length)return null;
  const choices=new Map();
  for(const p of schema.properties)for(const c of p.choices??[]){const e=inv.choices.get(c.uuid);if(e)choices.set(entityId(e),c);}
  const storedValues=Object.fromEntries(schema.properties.map(p=>[p.key,inv.properties.has(p.key)?decodePropertyValue(attr(node,entityIdent(inv.properties.get(p.key))),p,choices,referenced):undefined]));
  const values=withoutRetiredValues(structuredClone(storedValues));
  values.date_mode=resolvedDateMode(values);
  let conflict='';
  if(types.includes('block')) {
    const selector=schema.selectors.find(s=>s.nativeProperty==='block_type'),state=familyState(node,schema,selector,inv);
    try {const request=nativeTypeKey(node,schema,selector,inv);if(request&&request!==state.key)conflict=`Block type differs from the actual tag. Select the intended type to apply it.`;}catch(e){conflict=e.message;}
    if(state.conflict)conflict='Multiple Lecturer block types. Select one type to resolve.';
    // Actual tag governs fields. Never pretend that an unsynchronized native choice is applied.
    values.block_type=state.key;
    if(['browser-pane','group'].includes(state.key))Object.assign(values,await browserContext(node,inv,edges,gateway));
    else values.$context=await typeContext(node,inv,edges,gateway);
  }
  Object.assign(values,withContentContext(values,node,types,media));
  if(types.includes('slide')||types.includes('chapter')){
    const context=await (gateway.firstSlideContext?gateway.firstSlideContext(node):firstSlideContext(node,inv,gateway,{schema,edges}));
    if(types.includes('slide')){
      values.$firstSlide=context.firstSlide;values.$slideReference=Number.isInteger(context.reference)?context.reference:null;
    }else{
      values.$chapterStartReference=context.chapter??null;
    }
  }
  const keys=contextual??inheritedPropertyKeys(schema,types);
  const all=orderedFields(schema,keys).filter(p=>inv.properties.has(p.key)&&!p.deprecated);
  const suggestedAppIds=types.includes('app-component')&&all.some(p=>p.key==='app_component_app_id')
    ? await appIdSuggestions(node,schema,inv,gateway,edges):[];
  return {uuid:entityUuid(node),node,types,context,keys,values,storedValues,all,conflict,
    suggestedAppIds,visible:all.filter(p=>fieldIsVisible(p,values))};
}
export function parseOutlineValue(spec,input,inv) {
  if(spec.ui?.trim&&typeof input==='string')input=input.trim();
  validateAuthoringValue(spec,input);
  if(spec.choices) {
    const list=spec.cardinality==='many'?input:(input==null||input===''?[]:[input]);
    if(!Array.isArray(list))throw new Error('Expected a choice list.');
    const ids=list.map(key=>entityId(choiceEntity(spec,key,inv)));
    return {value:spec.cardinality==='many'?(ids.length?ids:null):ids[0]??null,entityId:true};
  }
  if(input==null||input==='')return {value:null,entityId:false};
  if(spec.type==='date')return {value:isoDate(input),entityId:false};
  if(spec.type==='number') {
    const n=Number(input);
    if(!Number.isFinite(n)||(spec.integer&&!Number.isInteger(n))||(spec.min!=null&&n<spec.min)||(spec.max!=null&&n>spec.max))throw new Error(`Invalid ${spec.label}: check its numeric range.`);
    return {value:n,entityId:false};
  }
  if(spec.type==='checkbox')return {value:input===true||input==='true',entityId:false};
  if(!['default','url'].includes(spec.type)||spec.cardinality==='many')throw new Error('Edit this field in More settings or Native fields.');
  if(spec.type==='url')new URL(input);
  return {value:String(input),entityId:false};
}
/** Read-back verification concerns the stored field, not contextual defaults,
 * slide ordering, or unrelated references elsewhere in the node. */
const normalizedField=value=>Array.isArray(value)?JSON.stringify([...value].sort()):JSON.stringify(value??null);
async function readOutlineField(node,spec,inv,gateway){
  const choices=new Map();
  for(const choice of spec.choices??[]){const entity=inv.choices.get(choice.uuid);if(entity)choices.set(entityId(entity),choice);}
  const raw=attr(node,entityIdent(inv.properties.get(spec.key)));
  const ids=propertyReferenceIds(raw,spec).filter(id=>!choices.has(id));
  const referenced=new Map((ids.length?await gateway.pullMany(ids):[]).map(e=>[entityId(e),e]));
  return decodePropertyValue(raw,spec,choices,referenced);
}
export function isOutputCaption(key){
  return key==='presentation_figure_caption'||key==='document_figure_caption';
}

// A missing native value falls back to the shared caption. Materialize the other
// output before clearing that fallback, even when the edited field is blank.
export async function saveRibbonText(options){
  const {key,model}=options;
  const shared=model.storedValues.figure_caption;
  if(!isOutputCaption(key)||!shared)return saveOutlineField(options);
  const peer=key==='presentation_figure_caption'?'document_figure_caption':'presentation_figure_caption';
  const changes={};
  if(!model.storedValues[peer])changes[peer]=shared;
  changes[key]=options.input;
  changes.figure_caption=null;
  let result;
  const stored={};
  try{
    for(const [field,input] of Object.entries(changes)){
      result=await saveOutlineField({...options,key:field,input});
      stored[field]=result.stored;
    }
  }catch(error){
    if(Object.keys(stored).length)throw new Error('Caption partly saved. Refresh and review both outputs. '+error.message);
    throw error;
  }
  return {...result,stored:stored[key],captionChanges:stored};
}

export async function saveOutlineField({gateway,installer,schema,inv,model,graph,key,input,visibilityMigration,defaultSettings={},onProgress=()=>{}}) {
  const spec=schema.properties.find(p=>p.key===key),property=inv.properties.get(key);
  if(!spec||!property)throw new Error('Install the requested property first.');
  return installer.exclusive(async()=>{
    const session=await installer.session();if(session.token!==graph)throw new Error('Graph changed. Reload the outline control.');
    const node=await gateway.block(model.uuid);if(!node)throw new Error('This node no longer exists.');
    const edges=await gateway.parentEdges();
    const known=new Map([...inv.tags].map(([key,tag])=>[entityId(tag),key]));
    const types=tagKeyClosure(directTagIds(node),known,edges);
    if(entityIdent(node))throw new Error('The node type changed. Refresh before editing.');
    const current=types.length?{context:{kind:'tagged'},keys:inheritedPropertyKeys(schema,types)}:await outlineModel(node,schema,inv,gateway,edges);
    if(!current||!current.keys.includes(key))throw new Error('The node type changed, content is unsupported or Slide context is unavailable. Refresh and reopen formatting before editing.');
    if(model.context?.kind==='contextual'&&(current.context.kind!=='contextual'||current.context.slideId!==model.context.slideId))throw new Error('Slide context changed. Refresh and reopen formatting.');
    if(current.context.kind==='contextual'){
      const definition=await gateway.property(spec.apiKey);
      const slideDefinition=await gateway.tag(entityUuid(inv.tags.get('slide')));
      if(!slideDefinition||entityId(slideDefinition)!==entityId(inv.tags.get('slide'))||entityIdent(slideDefinition)!==entityIdent(inv.tags.get('slide'))||attr(slideDefinition,'logseq.property/deleted-at')!=null)throw new Error('Slide schema definition changed. Refresh Setup before editing.');
      if(!definition||entityId(definition)!==entityId(property)||entityUuid(definition)!==entityUuid(property)||entityIdent(definition)!==entityIdent(property)||attr(definition,'logseq.property/deleted-at')!=null||propertyType(definition)!==spec.type||propertyCardinality(definition)!==spec.cardinality)throw new Error('Property schema definition changed. Refresh Setup before editing.');
      if(input!=null&&input!==''&&!fieldIsRelevant(spec,current.values))throw new Error('This field is no longer applicable to the content. Refresh and reopen formatting.');
    }
    if(spec.export?.path?.startsWith('browser.')){
      const latest=await outlineModel(node,schema,inv,gateway,edges);
      if(!latest||!fieldIsRelevant(spec,latest.values)||
          JSON.stringify(attr(node,'block/parent'))!==JSON.stringify(attr(model.node,'block/parent'))||
          model.values && model.values.$browserOwner!==latest.values.$browserOwner)
        throw Error('Browser placement or source changed. Refresh before saving.');
      if(key==='browser_initial' && input==='tab' && latest.values.browser_locked)
        throw Error('Unlock this pane before switching to Tab only.');
      if(key==='browser_locked' && input===true && latest.values.browser_initial==='tab')
        throw Error('Choose Shown before locking a Tab only pane.');
    }
    if(spec.deprecated)throw new Error('Retired Lecturer field: use Native fields to inspect preserved data.');
    const oldValue=await readOutlineField(node,spec,inv,gateway);
    if(current.context.kind==='contextual'&&model.storedValues&&Object.hasOwn(model.storedValues,key)&&normalizedField(model.storedValues[key])!==normalizedField(oldValue))throw new Error('This field changed elsewhere. Refresh and review before saving.');
    const requested=Array.isArray(input)?input:[input],old=Array.isArray(oldValue)?oldValue:[oldValue];
    if(requested.some(v=>spec.choices?.some(c=>c.key===v&&c.legacy)&&!old.includes(v)))throw new Error('Retired Lecturer choice is not available for new authoring.');
    // Never overwrite an external edit made after these controls were rendered.
    const before=attr(model.node,entityIdent(property)),now=attr(node,entityIdent(property));
    if(JSON.stringify(before)!==JSON.stringify(now))throw new Error('This field changed elsewhere. Refresh and review before saving.');
    onProgress('Writing property');
    if(key==='block_type') {
      const selector=schema.selectors.find(s=>s.nativeProperty===key);
      await switchTagFamily(gateway,session,model.uuid,schema,selector,input,inv);
      await syncNativeType(gateway,session,model.uuid,schema,selector,inv);
      await initializeDefaults(gateway,session,model.uuid,schema,inv,[input],()=>{},{overrides:defaultSettings});
      return {node:await gateway.block(model.uuid),edges};
    }
    await session.check();
    const parsed=parseOutlineValue(spec,input,inv);
    if(current.context.kind==='contextual'){
      const latest=await gateway.block(model.uuid);
      const context=await resolveFormattingContext(latest,inv,await gateway.parentEdges(),gateway);
      if(context.kind!=='contextual'||context.slideId!==current.context.slideId)throw new Error('Slide context changed. Refresh and reopen formatting.');
      if(['block/title','logseq.property.node/display-type','logseq.property.code/lang'].some(k=>JSON.stringify(attr(latest,k))!==JSON.stringify(attr(node,k)))||JSON.stringify(attr(latest,entityIdent(property)))!==JSON.stringify(attr(node,entityIdent(property))))throw new Error('Content or field changed elsewhere. Refresh and review before saving.');
      if(normalizedField(await readOutlineField(latest,spec,inv,gateway))!==normalizedField(oldValue))throw new Error('This field changed elsewhere. Refresh and review before saving.');
      await session.check();
    }
    if(key==='visibility') {
      await visibilityMigration.commit(session,inv,visibilitySnapshot(node,schema,inv),input||null);return {node:await gateway.block(model.uuid),edges};
    }
    if(spec.type==='date')await gateway.setDateValue(model.uuid,property,parsed.value,session);
    else await session.write(()=>gateway.setValue(model.uuid,property,parsed.value,{entityId:parsed.entityId}));
    onProgress('Verifying stored property');
    const after=await gateway.block(model.uuid);if(!after)throw new Error('The saved node is no longer available.');
    const stored=await readOutlineField(after,spec,inv,gateway);
    await session.check();
    const expected=parsed.value==null?undefined:spec.choices?input:parsed.value;
    const normalize=v=>Array.isArray(v)?JSON.stringify([...v].sort()):JSON.stringify(v??null);
    // Verify stored data only; inferred display defaults do not belong here.
    if(normalize(stored)!==normalize(expected))throw new Error(`Stored ${spec.label} failed read-back verification.`);
    return {node:after,edges,stored};
  });
}
