import test from 'node:test';import assert from 'node:assert/strict';
import definition from '../config/schema.js';
import {resolveSchema,entityId,entityUuid,entityIdent,attr,referenceIds} from '../src/model.js';
import {MemoryGateway,MemoryStore} from './mock-gateway.js';
import {SchemaInstaller} from '../src/installer.js';
import {initializeDefaults,DEFAULT_CHOICE} from '../src/authoring-defaults.js';
import {validateDefaultSettings,validateDefaultValue,resolvedDefaults,DefaultSettings} from '../src/default-settings.js';
import {AuthoringController} from '../src/authoring-controller.js';
async function setup(){const g=new MemoryGateway(),s=await resolveSchema(definition),store=new MemoryStore(),i=new SchemaInstaller(g,s,store);await i.install('ll.');const inv=await i.inventory(),session=await i.session(),service=new DefaultSettings({schema:s,gateway:g,installer:i,store,getRuntime:()=>i.inventory()});return {g,s,store,i,inv,session,service};}
const id=(s,inv,p,key)=>entityId(inv.choices.get(s.properties.find(p2=>p2.key===p).choices.find(c=>c.key===key).uuid));
test('preferences accept choice, multi-choice, numeric, boolean, URL and date values, rejecting foreign fields',async()=>{
 const {s}=await setup();assert.deepEqual(validateDefaultSettings(s,{publication:{outputs:['document'],publication_date:'2027-01-03',author:'Ada'},slide:{slide_layout:'columns',advance_interval:0},chapter:{page_break:false},'browser-pane':{browser_url:'https://example.org'}}).chapter.page_break,false);
 for(const input of [{unknown:{}},{node:{}},{publication:{slide_layout:'flow'}},{block:{block_type:'callout'}},{publication:{outputs:[]}},{slide:{advance_interval:-1}},{publication:{publication_date:'2026-02-30'}}])assert.throws(()=>validateDefaultSettings(s,input));
});
test('Block defaults inherit into subtypes and a child override/no-start wins',async()=>{
 const {s}=await setup();let v=resolvedDefaults(s,['group'],{block:{reveal_effect:'fade-in',visibility:'document'},group:{visibility:null,tone:'warning'}});
 assert.equal(v.get('reveal_effect').value,'fade-in');assert.equal(v.get('visibility').value,null);assert.equal(v.get('tone').value,'warning');
});
test('graph settings do not affect another graph and saving does not write author content',async()=>{
 const {service,g,inv}=await setup();const node=g.insert({'block/title':'Existing','block/tags':[entityId(inv.tags.get('slide'))]});const before=structuredClone(node);
 await service.save(g.token,{slide:{slide_layout:'stack'}});assert.deepEqual(node,before);assert.equal(service.get(g.token).slide.slide_layout,'stack');assert.deepEqual(service.get('another-graph'),{});
});
test('explicit Structure start value aligns the native default without rewriting existing values',async()=>{
 const {service,g,s,inv}=await setup();const p=inv.properties.get('structure'),old=id(s,inv,'structure','chapters');const node=g.insert({[entityIdent(p)]:old});
 await service.save(g.token,{publication:{structure:'flat'}});assert.equal(node[entityIdent(p)],old);assert.equal(referenceIds(attr(await g.byUuid(entityUuid(p)),DEFAULT_CHOICE))[0],id(s,inv,'structure','flat'));
});
test('No start value removes native Structure default and survives reinstall and verification',async()=>{
 const {service,g,i,inv}=await setup();await service.save(g.token,{publication:{structure:null}});assert.equal(referenceIds(attr(await g.byUuid(entityUuid(inv.properties.get('structure'))),DEFAULT_CHOICE)).length,0);
 await i.install('ll.');const verified=await i.verifyStored();assert.ok(verified);assert.equal(referenceIds(attr(await g.byUuid(entityUuid(inv.properties.get('structure'))),DEFAULT_CHOICE)).length,0);
});
test('explicit Structure flat survives install instead of reverting to the shipped default',async()=>{
 const {service,g,s,i,inv}=await setup();await service.save(g.token,{publication:{structure:'flat'}});await i.install('ll.');await i.verifyStored();
 assert.equal(referenceIds(attr(await g.byUuid(entityUuid(inv.properties.get('structure'))),DEFAULT_CHOICE))[0],id(s,inv,'structure','flat'));
});
test('resetting the override restores the configured Structure default',async()=>{
 const {service,g,s,inv}=await setup();await service.save(g.token,{publication:{structure:null}});await service.save(g.token,{});
 assert.equal(referenceIds(attr(await g.byUuid(entityUuid(inv.properties.get('structure'))),DEFAULT_CHOICE))[0],id(s,inv,'structure','chapters'));
});
test('custom native Structure default is preserved when changing an unrelated preference',async()=>{
 const {service,g,s,inv}=await setup();g.get(inv.properties.get('structure'))[DEFAULT_CHOICE]=id(s,inv,'structure','flat');await service.save(g.token,{slide:{slide_type:'standard'}});
 assert.equal(g.get(inv.properties.get('structure'))[DEFAULT_CHOICE],id(s,inv,'structure','flat'));
});
test('missing defaults honor choices and primitive types while preserving false, zero and explicit values',async()=>{
 const {g,s,inv,session}=await setup(),node=g.insert({[entityIdent(inv.properties.get('slide_layout'))]:id(s,inv,'slide_layout','rows'),[entityIdent(inv.properties.get('advance_interval'))]:0});
 await initializeDefaults(g,session,entityUuid(node),s,inv,['slide'],()=>{},{overrides:{slide:{slide_layout:'columns',slide_type:'standard',advance_interval:700,column_tracks:'1fr 2fr'}}});
 assert.equal(node[entityIdent(inv.properties.get('slide_layout'))],id(s,inv,'slide_layout','rows'));assert.equal(node[entityIdent(inv.properties.get('advance_interval'))],0);assert.equal(node[entityIdent(inv.properties.get('column_tracks'))],'1fr 2fr');
 const chapter=g.insert({});await initializeDefaults(g,session,entityUuid(chapter),s,inv,['chapter'],()=>{},{overrides:{chapter:{page_break:false}}});assert.equal(chapter[entityIdent(inv.properties.get('page_break'))],false);
});
test('No start value does not clear an existing value or force an explicit visibility override',async()=>{
 const {g,s,inv,session}=await setup(),node=g.insert({[entityIdent(inv.properties.get('outputs'))]:[id(s,inv,'outputs','presentation')]});
 await initializeDefaults(g,session,entityUuid(node),s,inv,['publication'],()=>{},{overrides:{publication:{outputs:null,visibility:null}}});
 assert.deepEqual(node[entityIdent(inv.properties.get('outputs'))],[id(s,inv,'outputs','presentation')]);assert.equal(node[entityIdent(inv.properties.get('visibility'))],undefined);
});
test('a stale preferences panel refuses to save into another graph',async()=>{
 const {service,g}=await setup(),token=g.token,before=g.writes.length;g.token='new-graph';await assert.rejects(service.save(token,{publication:{structure:'flat'}}),/Graph changed/);assert.equal(g.writes.length,before);
});
test('validation fails before any native metadata write',async()=>{
 const {service,g}=await setup(),before=g.writes.length;await assert.rejects(service.save(g.token,{publication:{structure:'flat'},slide:{slide_layout:'bad'}}),/valid start value/);assert.equal(g.writes.length,before);
});
test('silent native default write fails before saving successful preferences',async()=>{
 const {service,g}=await setup();g.setDefinitionReference=async()=>{};await assert.rejects(service.save(g.token,{publication:{structure:'flat'}}),/read-back failed/);assert.deepEqual(service.get(g.token),{});
});
test('configurable defaults apply on native Slide tag creation; ordinary changes never refill a cleared field',async()=>{
 const {g,s,i,inv}=await setup();const tag=inv.tags.get('slide'),node=g.insert({'block/tags':[entityId(tag)]}),events=[];
 const controller=new AuthoringController({gateway:g,installer:i,schema:s,getRuntime:async()=>inv,getDefaultSettings:()=>({slide:{slide_layout:'columns'}}),onTagged:e=>events.push(e)});
 controller.notify({txData:[[entityId(node),'block/tags',entityId(tag),1,true]]});await controller.flush();assert.equal(node[entityIdent(inv.properties.get('slide_layout'))],id(s,inv,'slide_layout','columns'));assert.equal(events[0].uuid,entityUuid(node));
 delete node[entityIdent(inv.properties.get('slide_layout'))];controller.notify({txData:[[entityId(node),'block/title','changed',2,true]]});await controller.flush();assert.equal(node[entityIdent(inv.properties.get('slide_layout'))],undefined);controller.dispose();
});
test('a tag removed before queued work runs does not initialize defaults or open an editor',async()=>{
 const {g,s,i,inv}=await setup(),node=g.insert({'block/tags':[]});let opened=0;const c=new AuthoringController({gateway:g,installer:i,schema:s,getRuntime:async()=>inv,onTagged:()=>opened++});
 c.notify({txData:[[entityId(node),'block/tags',entityId(inv.tags.get('publication')),1,true]]});await c.flush();assert.equal(opened,0);assert.equal(node[entityIdent(inv.properties.get('outputs'))],undefined);c.dispose();
});
test('a newly added subtype receives its configured value and inherited Block defaults',async()=>{
 const {g,s,i,inv}=await setup(),tag=inv.tags.get('group'),node=g.insert({'block/tags':[entityId(tag)]});const c=new AuthoringController({gateway:g,installer:i,schema:s,getRuntime:async()=>inv,getDefaultSettings:()=>({block:{reveal_effect:'fade-up'},group:{tone:'warning'}})});
 c.notify({txData:[[entityId(node),'block/tags',entityId(tag),1,true]]});await c.flush();assert.equal(node[entityIdent(inv.properties.get('tone'))],id(s,inv,'tone','warning'));assert.equal(node[entityIdent(inv.properties.get('reveal_effect'))],id(s,inv,'reveal_effect','fade-up'));c.dispose();
});
test('literal numbers matching an empty-placeholder entity ID are preserved',async()=>{
 const {g,s,inv,session}=await setup();const placeholder=g.insert({'db/ident':'logseq.property/empty-placeholder'});
 const p=inv.properties.get('advance_interval'),node=g.insert({[entityIdent(p)]:entityId(placeholder)});
 await initializeDefaults(g,session,entityUuid(node),s,inv,['slide'],()=>{},{overrides:{slide:{advance_interval:10000}}});assert.equal(node[entityIdent(p)],entityId(placeholder));
});
test('numeric defaults verify DB value nodes and preserve an existing zero',async()=>{
 const {g,s,inv,session}=await setup(),p=inv.properties.get('advance_interval'),node=g.insert({});
 const write=g.setValue.bind(g);
 g.setValue=async(uuid,property,value,options)=>{
  if(property===p){const ref=g.insert({':logseq.property/value':value});g.get(await g.byUuid(uuid))[entityIdent(p)]={id:entityId(ref)};}
  else await write(uuid,property,value,options);
 };
 await initializeDefaults(g,session,entityUuid(node),s,inv,['slide'],()=>{},{overrides:{slide:{advance_interval:10000}}});
 const raw=structuredClone(node[entityIdent(p)]);assert.equal(g.get(raw)[':logseq.property/value'],10000);
 g.get(raw)[':logseq.property/value']=0;
 await initializeDefaults(g,session,entityUuid(node),s,inv,['slide'],()=>{},{overrides:{slide:{advance_interval:20000}}});
 assert.deepEqual(node[entityIdent(p)],raw);assert.equal(g.get(raw)[':logseq.property/value'],0);
});
