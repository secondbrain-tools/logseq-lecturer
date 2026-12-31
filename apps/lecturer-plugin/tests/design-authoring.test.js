import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import definition from '../config/schema.js';
import styles from '../config/styles.js';
import {resolveSchema,validateSchema,entityId,entityIdent,inheritedPropertyKeys} from '../src/model.js';
import {detectContent,withContentContext} from '../src/content-context.js';
import {availableChoices,fieldIsRelevant} from '../src/field-ui.js';
import {authoringContract,validateAuthoringValue} from '../src/authoring-contract.js';
import {preparePreset,availablePresets} from '../src/authoring-presets.js';
import {outlineModel,saveOutlineField} from '../src/outline-fields.js';
import {computeVisual} from '../src/style-engine.js';
import {SchemaInstaller} from '../src/installer.js';
import {MemoryGateway,MemoryStore} from './mock-gateway.js';

const schema=await resolveSchema(definition),p=key=>schema.properties.find(p=>p.key===key);
test('the contract accounts for every native field and separates output scopes',()=>{
  const contract=authoringContract(schema);
  assert.equal(contract.stage,'authoring-first');assert.equal(contract.exportIntegration,'qualified');
  assert.equal(contract.fields.length,schema.properties.length);
  for(const field of contract.fields){assert.ok(field.path,field.key);assert.ok(field.target,field.key);}
  assert.equal(p('slide_layout').export.target,'presentation');assert.equal(p('layout_common').export.target,'shared');
  assert.equal(p('document_layout').export.target,'document');
  const aliases=new Set(contract.fields.flatMap(f=>f.legacy));
  for(const key of ['p.transition','p.fragment','p.autoanimate','p.col','p.line-numbers','d.break-lines','p.lightbox','d.fig','b.bibliography','p.slide-bibliography','b.as-table.dual-row','b.as-table.dual-column','p.drawio-viewport'])assert.ok(aliases.has(key),key);
});
test('all released keys, native types and choice UUIDs survive the additive schema',async()=>{
  const old=JSON.parse(await fs.readFile(new URL('./fixtures/authoring-v4-identities.json',import.meta.url),'utf8'));
  for(const t of old.tags){const now=schema.tags.find(n=>n.key===t.key);assert.equal(now.uuid,t.uuid);assert.deepEqual(now.parents,t.parents);}
  for(const oldProperty of old.properties){const now=p(oldProperty.key);for(const key of ['apiKey','type','cardinality'])assert.equal(now[key],oldProperty[key]);for(const c of oldProperty.choices)assert.equal(now.choices.find(n=>n.key===c.key)?.uuid,c.uuid);}
});
test('mixed media is detected without turning code examples into image fields',()=>{
  assert.deepEqual(new Set(detectContent('Text ![Diagram](../assets/a.png)\n```js\nconst n = 1;\n```').kinds),new Set(['image','code']));
  assert.deepEqual(detectContent('```md\n![image](x.png)\n$math$\n```').kinds,['code']);
  assert.deepEqual(detectContent('`![example](x.png)` and `{{renderer :drawio, x}}`').kinds,[]);
  assert.deepEqual(detectContent('~~~md\n![image](x.png)\n~~~').kinds,['code']);
  assert.deepEqual(detectContent('![film](demo.webm)\n{{renderer :drawio, diagram.svg}}').kinds,['video','diagram']);
  assert.deepEqual(detectContent('```mermaid\ngraph LR\n```').kinds,['diagram']);
  for(const macro of ['bermaid, 445','bermaid','mermaid_66b0fcff-ea9e-4909-9aab-554186001e73, 3']){
    assert.deepEqual(detectContent(`{{renderer :${macro}}}`).kinds,['diagram']);
    assert.deepEqual(detectContent('`{{renderer :'+macro+'}}`').kinds,[]);
  }
  assert.deepEqual(withContentContext({}, {':logseq.property.node/display-type':':code',':logseq.property.code/lang':'Mermaid'}).$content,['diagram']);
  assert.ok(detectContent('| Name | Value |\n| --- | --- |\n| A | 1 |').kinds.includes('table'));
});
test('content hints gate fields but revealing fields never changes the content',()=>{
  const node={'block/title':'```python\nprint(1)\n```'},values=withContentContext({block_type:'block'},node,['block']);
  assert.ok(fieldIsRelevant(p('code_line_numbers'),values));assert.equal(fieldIsRelevant(p('media_width'),values),false);
  assert.ok(fieldIsRelevant(p('media_width'),values,{showAll:true}));assert.equal(node['block/title'],'```python\nprint(1)\n```');
});
test('View choices follow the actual type and retain an incompatible stored choice',()=>{
  const normal=availableChoices(p('view'),{block_type:'block'}).map(c=>c.key);
  const table=availableChoices(p('view'),{block_type:'table'}).map(c=>c.key);
  assert.ok(normal.includes('card'));assert.ok(!normal.includes('table-card'));assert.ok(table.includes('table-card'));assert.ok(!table.includes('card'));
  assert.ok(availableChoices(p('view'),{block_type:'block',view:'table-card'}).some(c=>c.key==='table-card'));
  assert.ok(!availableChoices(p('block_type'),{}).some(c=>c.key==='callout'));
  assert.ok(availableChoices(p('block_type'),{block_type:'callout'}).some(c=>c.key==='callout'));
  assert.ok(availableChoices(p('default_table_view'),{}).some(c=>c.key==='table-showcase'));
});
test('table structural options and layout contexts do not silently convert data',()=>{
  const v={block_type:'table',table_orientation:'columns',table_merge_columns:true};
  assert.equal(fieldIsRelevant(p('slide_layout'),v),false);
  const keys=availableChoices(p('table_image_position'),v).map(c=>c.key);
  assert.ok(keys.includes('right'));assert.ok(!keys.includes('bottom'));assert.equal(v.table_orientation,'columns');
});
test('all fragment choices disclose their step settings, including custom effects',()=>{
  for(const effect of ['grow','highlight-red','custom'])assert.ok(fieldIsRelevant(p('reveal_step'),{reveal_effect:effect}));
  assert.equal(fieldIsRelevant(p('reveal_step'),{reveal_effect:'immediate'}),false);
  assert.equal(fieldIsRelevant(p('reveal_custom'),{reveal_effect:'custom'}),true);
});
test('presets produce an explicit field preview without tags, content or stored-value mutation',()=>{
  const model={types:['block'],keys:inheritedPropertyKeys(schema,['block']),values:{block_type:'block',view:'hero',tone:'neutral'}};
  const before=structuredClone(model),changes=preparePreset(schema,model,'warning');
  assert.deepEqual(changes.map(c=>[c.key,c.input]),[['view','callout'],['tone','warning']]);assert.deepEqual(model,before);
  assert.equal(changes[0].previous,'hero');assert.ok(!availablePresets(schema,model).some(p=>p.key==='table-showcase'));
});
test('text ranges, lengths and theme data are validated in one shared path',()=>{
  for(const value of ['1-3|5,7','1, 3-5'])assert.doesNotThrow(()=>validateAuthoringValue(p('code_highlights'),value));
  assert.throws(()=>validateAuthoringValue(p('code_highlights'),'first'),/line numbers/);
  for(const value of ['80%','12cm','2rem','auto','calc(100% - 2rem)'])assert.doesNotThrow(()=>validateAuthoringValue(p('media_width'),value));
  assert.throws(()=>validateAuthoringValue(p('media_width'),'12;display:none'),/length/);
  assert.doesNotThrow(()=>validateAuthoringValue(p('theme_extensions'),'{"space": 0}'));
  assert.throws(()=>validateAuthoringValue(p('theme_extensions'),'[]'),/JSON object/);
});
test('declarative conditions and preset references fail before native writes',()=>{
  const bad=structuredClone(definition);bad.presets[0].values.missing=true;assert.throws(()=>validateSchema(bad),/preset field/);
  const choices=structuredClone(definition);choices.properties.find(p=>p.key==='view').choices[0].when={property:'absent',exists:true};assert.throws(()=>validateSchema(choices),/Unknown condition/);
});
test('views and tones decorate authoring blocks independently',()=>{
  assert.ok(fieldIsRelevant(schema.properties.find(p=>p.key==='tone'),{block_type:'block'}));
  const card=computeVisual(['block'],{view:'card',tone:'warning'},schema,styles);
  assert.equal(card.label,'Card / Warning');assert.ok(card.frame.border);
  const group=computeVisual(['group'],{view:'callout',tone:'success'},schema,styles);assert.equal(group.label,'Callout / Success');
  assert.equal(computeVisual(['block'],{view:'callout',tone:'neutral'},schema,styles).label,'Callout');
  assert.equal(computeVisual(['output-note'],{view:'card',tone:'warning'},schema,styles).label,'Output note');
});
test('v4 install upgrades in place, retains authored values and verifies new associations',async()=>{
  const old=JSON.parse(await fs.readFile(new URL('./fixtures/schema-v4.json',import.meta.url),'utf8'));
  const gateway=new MemoryGateway(),store=new MemoryStore(),previous=new SchemaInstaller(gateway,old,store);
  await previous.install('ll.');const before=await previous.inventory();
  const oldChoice=old.properties.find(p=>p.key==='callout_kind').choices.find(c=>c.key==='warning');
  const node=gateway.insert({'block/title':'Existing warning','block/tags':[entityId(before.tags.get('callout'))],[entityIdent(before.properties.get('callout_kind'))]:entityId(before.choices.get(oldChoice.uuid))});
  const original=structuredClone(node),installer=new SchemaInstaller(gateway,schema,store);
  const result=await installer.install('ll.');assert.equal(result.verification.ok,true);assert.deepEqual(node,original);
  const inv=await installer.inventory();for(const [key,entity]of before.tags)assert.equal(entityId(inv.tags.get(key)),entityId(entity));
  for(const [key,entity]of before.properties)assert.equal(entityId(inv.properties.get(key)),entityId(entity));
  assert.ok(inv.tags.has('group'));assert.ok(inv.tags.has('table'));assert.ok(inv.properties.has('view'));
  const baseline=await outlineModel(node,schema,inv,gateway,await gateway.parentEdges());
  await saveOutlineField({gateway,installer,schema,inv,model:baseline,graph:gateway.token,key:'tone',input:'success'});
  assert.equal(node['block/title'],'Existing warning');assert.equal(node[entityIdent(inv.properties.get('callout_kind'))],original[entityIdent(before.properties.get('callout_kind'))]);
  const after=await outlineModel(node,schema,inv,gateway,await gateway.parentEdges());assert.equal(after.values.tone,'success');assert.ok(!after.visible.some(p=>p.key==='callout_kind'));
});

test('native DB code metadata exposes code controls without parsing example media as content',()=>{
 const values=withContentContext({}, {':logseq.property.node/display-type':':code',':logseq.property.code/lang':'Python','block/title':'![example](image.png)'},[]);
 assert.deepEqual(values.$content,['code']);assert.deepEqual(values.$languages,['python']);
 assert.ok(fieldIsRelevant(p('code_line_numbers'),values));assert.equal(fieldIsRelevant(p('media_width'),values),false);
});
test('media size is chosen per output, with cropping only for a fixed frame (media-sizing)',()=>{
  const contract=authoringContract(schema),field=key=>contract.fields.find(f=>f.key===key);
  const presentation=field('presentation_media_size'),document=field('document_media_size');
  assert.equal(presentation.path,'media.size');assert.deepEqual(presentation.semantics.targets,['presentation']);
  assert.deepEqual(presentation.choices.map(c=>[c.key,c.label]),[['fit','Fit to slide'],['fill','Fill free space'],['fixed','Fixed size'],['original','Original size']]);
  assert.deepEqual(presentation.semantics.defaults.effective,{kind:'value',value:'fit'});
  assert.equal(document.path,'media.size');assert.deepEqual(document.semantics.targets,['document']);
  assert.deepEqual(document.choices.map(c=>c.key),['text','original','fixed']);
  assert.deepEqual(document.semantics.defaults.effective,{kind:'value',value:'text'});
  for(const key of ['presentation_media_size','document_media_size','presentation_media_preferred_height','document_media_max_height'])
    assert.deepEqual(field(key).semantics.contentKinds,['image','video','diagram'],key);
  // Cropping keeps its storage key; Natural is a retired choice, not a removed one.
  const fit=field('media_fit');
  assert.deepEqual(fit.choices.map(c=>[c.key,c.label,c.legacy]),[['contain','Show whole image',false],['cover','Fill frame and crop edges',false],['natural','Natural (retired)',true]]);
  for(const key of ['media_width','media_height','presentation_media_autoscale'])assert.equal(field(key).semantics.status,'retired',key);
  assert.ok(schema.version>=19,'media-sizing raised the schema to version 19');
  const image=withContentContext({block_type:'block'},{'block/title':'![chart](../assets/a.png)'},['block']);
  const code=withContentContext({block_type:'block'},{'block/title':'```python\nprint(1)\n```'},['block']);
  const shown=(key,values)=>fieldIsRelevant(p(key),{...image,...values});
  assert.ok(shown('presentation_media_size',{}));assert.equal(fieldIsRelevant(p('presentation_media_size'),code),false);
  // Unset size means Fit to slide, so its fields are offered; Fixed size swaps them for width and height.
  assert.ok(shown('presentation_media_preferred_height',{}));assert.ok(shown('presentation_media_min_height',{presentation_media_size:'fill'}));
  assert.equal(shown('presentation_media_preferred_height',{presentation_media_size:'fixed'}),false);
  assert.equal(shown('presentation_media_width',{}),false);assert.ok(shown('presentation_media_width',{presentation_media_size:'fixed'}));
  assert.ok(shown('document_media_max_height',{}));assert.equal(shown('document_media_max_height',{document_media_size:'original'}),false);
  // Cropping only once one output has a complete fixed frame.
  assert.equal(shown('media_fit',{}),false);
  assert.equal(shown('media_fit',{presentation_media_size:'fixed',presentation_media_width:'600px'}),false);
  assert.ok(shown('media_fit',{presentation_media_size:'fixed',presentation_media_width:'600px',presentation_media_height:'300px'}));
  assert.ok(shown('media_fit',{document_media_size:'fixed',document_media_width:'80mm',document_media_height:'40mm'}));
  for(const value of ['6em','30%','120px'])assert.doesNotThrow(()=>validateAuthoringValue(p('presentation_media_preferred_height'),value));
  assert.throws(()=>validateAuthoringValue(p('document_media_max_height'),'5 apples'));
});
