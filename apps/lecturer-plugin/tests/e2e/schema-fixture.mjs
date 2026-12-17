/** Minimal real native schema for layout-save acceptance. The full schema
 * installer has its own tests; this fixture exercises the actual editor SDK. */
import {call} from './host.mjs';
import {entityId,entityUuid} from '../../src/model.js';
export async function ensureLayoutSchema(frame,schema){
  for(const key of ['publication','slide']){
    const spec=schema.tags.find(t=>t.key===key);
    if(!await call(frame,'Editor','getTag',spec.uuid))await call(frame,'Editor','createTag','ll.'+spec.name,{uuid:spec.uuid});
  }
  const spec=schema.properties.find(p=>p.key==='slide_layout');
  let property=await call(frame,'Editor','getProperty',spec.apiKey);
  if(!property){
    await call(frame,'Editor','upsertProperty',spec.apiKey,{type:spec.type,cardinality:spec.cardinality,hide:false},{name:spec.apiKey});
    property=await call(frame,'Editor','getProperty',spec.apiKey);
  }
  const choices=[];
  for(const choice of spec.choices){
    let node=await call(frame,'Editor','getBlock',choice.uuid);
    if(!node)node=await call(frame,'Editor','insertBlock',entityUuid(property),choice.label,{sibling:false,end:true,customUUID:choice.uuid});
    await call(frame,'Editor','upsertBlockProperty',choice.uuid,'logseq.property/created-from-property',entityId(property),{reset:false,entityId:true});
    choices.push(entityUuid(node));
  }
  await call(frame,'Editor','addPropertyValueChoices',entityUuid(property),choices);
}

/** Existing content properties, intentionally not linked to a Block tag. */
export async function ensureCodeFormattingSchema(frame,schema){
  await ensureLayoutSchema(frame,schema);
  for(const key of ['block','table']){const tag=schema.tags.find(t=>t.key===key);if(!await call(frame,'Editor','getTag',tag.uuid))await call(frame,'Editor','createTag','ll.'+tag.name,{uuid:tag.uuid});}
  for(const key of ['code_line_numbers','code_highlights','code_width','code_max_height','code_break_lines','figure_caption','presentation_figure_caption','document_figure_caption','figure_label','figure_reference','presentation_media_preferred_height']){
    const spec=schema.properties.find(p=>p.key===key);
    if(!await call(frame,'Editor','getProperty',spec.apiKey))await call(frame,'Editor','upsertProperty',spec.apiKey,{type:spec.type,cardinality:spec.cardinality,hide:false},{name:spec.apiKey});
  }
}

/** Header/detail acceptance uses existing native definitions and stable choices. */
export async function ensureRibbonSchema(frame,schema,additional=[]){
 await ensureCodeFormattingSchema(frame,schema);
 for(const key of ['slide_type','block_type','visibility','margin','margin_left','outputs','layout_gap','hide_chrome',...additional]){
  const spec=schema.properties.find(p=>p.key===key);
  let property=await call(frame,'Editor','getProperty',spec.apiKey);
  if(!property){await call(frame,'Editor','upsertProperty',spec.apiKey,{type:spec.type,cardinality:spec.cardinality,hide:false},{name:spec.apiKey});property=await call(frame,'Editor','getProperty',spec.apiKey);}
  const choices=[];
  for(const choice of spec.choices??[]){
   let node=await call(frame,'Editor','getBlock',choice.uuid);
   if(!node)node=await call(frame,'Editor','insertBlock',entityUuid(property),choice.label,{sibling:false,end:true,customUUID:choice.uuid});
   await call(frame,'Editor','upsertBlockProperty',choice.uuid,'logseq.property/created-from-property',entityId(property),{reset:false,entityId:true});choices.push(entityUuid(node));
  }
  if(choices.length)await call(frame,'Editor','addPropertyValueChoices',entityUuid(property),choices);
 }
}
