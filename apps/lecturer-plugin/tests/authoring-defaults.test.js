import test from 'node:test';
import assert from 'node:assert/strict';
import definition from '../config/schema.js';
import {resolveSchema,entityId,entityUuid,entityIdent,attr,referenceIds,validateSchema} from '../src/model.js';
import {MemoryGateway,MemoryStore} from './mock-gateway.js';
import {SchemaInstaller} from '../src/installer.js';
import {initializeDefaults,configureNativeDefault,DEFAULT_CHOICE,rawIsAbsent} from '../src/authoring-defaults.js';
async function setup(){const g=new MemoryGateway(),s=await resolveSchema(definition),i=new SchemaInstaller(g,s,new MemoryStore());await i.install('ll.');const inv=await i.inventory(),session=await i.session();return {g,s,i,inv,session};}
const spec=(s,k)=>s.properties.find(p=>p.key===k);
const choice=(s,inv,p,k)=>entityId(inv.choices.get(spec(s,p).choices.find(c=>c.key===k).uuid));
test('publication defaults are both outputs, chapters, and dynamic date mode; no actual date is saved',async()=>{
 const {g,s,inv,session}=await setup(),node=g.insert({'block/title':'New','block/tags':[entityId(inv.tags.get('publication'))]});
 const changes=await initializeDefaults(g,session,entityUuid(node),s,inv,['publication']);
 assert.deepEqual(changes,['outputs','structure','date_mode']);
 assert.deepEqual(node[entityIdent(inv.properties.get('outputs'))],[choice(s,inv,'outputs','presentation'),choice(s,inv,'outputs','document')]);
 assert.equal(node[entityIdent(inv.properties.get('structure'))],choice(s,inv,'structure','chapters'));
 assert.equal(node[entityIdent(inv.properties.get('date_mode'))],choice(s,inv,'date_mode','generation'));
 assert.equal(node[entityIdent(inv.properties.get('date_label'))],undefined);assert.equal(node[entityIdent(inv.properties.get('publication_date'))],undefined);
});
test('repeat defaults are idempotent and never add a second output to a deliberate selection',async()=>{
 const {g,s,inv,session}=await setup(),node=g.insert({'block/title':'Existing',[entityIdent(inv.properties.get('outputs'))]:[choice(s,inv,'outputs','presentation')]});
 await initializeDefaults(g,session,entityUuid(node),s,inv,['publication']);const n=g.writes.length;
 await initializeDefaults(g,session,entityUuid(node),s,inv,['publication']);assert.equal(g.writes.length,n);
 assert.deepEqual(node[entityIdent(inv.properties.get('outputs'))],[choice(s,inv,'outputs','presentation')]);
});
test('legacy free text date label gets Custom label source and retains its original value',async()=>{
 const {g,s,inv,session}=await setup(),node=g.insert({[entityIdent(inv.properties.get('date_label'))]:'Winter semester 2026/27'});
 await initializeDefaults(g,session,entityUuid(node),s,inv,['publication']);
 assert.equal(node[entityIdent(inv.properties.get('date_mode'))],choice(s,inv,'date_mode','custom'));
 assert.equal(node[entityIdent(inv.properties.get('date_label'))],'Winter semester 2026/27');
});
test('existing fixed date is retained, and empty placeholders are not treated as missing',async()=>{
 const {g,s,inv,session}=await setup(),node=g.insert({[entityIdent(inv.properties.get('publication_date'))]:9000,[entityIdent(inv.properties.get('outputs'))]:{'db/id':9001}});
 await initializeDefaults(g,session,entityUuid(node),s,inv,['publication']);
 assert.equal(node[entityIdent(inv.properties.get('date_mode'))],choice(s,inv,'date_mode','fixed'));
 assert.deepEqual(node[entityIdent(inv.properties.get('outputs'))],{'db/id':9001});
 assert.equal(rawIsAbsent(false),false);assert.equal(rawIsAbsent(0),false);assert.equal(rawIsAbsent(''),false);
});
test('silent missing-value writes fail read-back',async()=>{
 const {g,s,inv,session}=await setup(),node=g.insert({});g.setValue=async()=>{};
 await assert.rejects(initializeDefaults(g,session,entityUuid(node),s,inv,['publication']),/read-back failed/);
});
test('native single-choice default is installed after native choices and is stable on a rerun',async()=>{
 const {g,s,i,inv}=await setup(),p=inv.properties.get('structure');
 assert.equal(referenceIds(attr(p,DEFAULT_CHOICE))[0],choice(s,inv,'structure','chapters'));
 const before=g.writes.filter(k=>k==='set-definition-ref').length;await i.install('ll.');
 assert.equal(g.writes.filter(k=>k==='set-definition-ref').length,before);
});
test('custom native default is preserved rather than reset by schema updates',async()=>{
 const {g,s,i,inv}=await setup();g.get(inv.properties.get('structure'))[DEFAULT_CHOICE]=choice(s,inv,'structure','flat');await i.install('ll.');
 assert.equal(g.get(inv.properties.get('structure'))[DEFAULT_CHOICE],choice(s,inv,'structure','flat'));
});
test('schema validates initializer defaults and native property selector',()=>{
 const bad=structuredClone(definition);bad.tags.find(t=>t.key==='publication').defaults.outputs=['imaginary'];assert.throws(()=>validateSchema(bad),/Invalid default/);
 const unknown=structuredClone(definition);unknown.selectors[0].nativeProperty='missing';assert.throws(()=>validateSchema(unknown),/Unknown native selector/);
});
test('Visibility hides when empty while Slide type, Layout, Reveal effect and native Block type remain discoverable',()=>{
 const p=k=>definition.properties.find(p=>p.key===k);
 assert.equal(p('visibility').ui.hideWhenEmpty,true);
 for(const k of ['slide_type','slide_layout','reveal_effect','block_type'])assert.equal(p(k).ui.hideWhenEmpty,false);
});
test('unacknowledged native default write blocks installer success',async()=>{
 const g=new MemoryGateway(),s=await resolveSchema(definition),i=new SchemaInstaller(g,s,new MemoryStore());g.setDefinitionReference=async()=>{};
 await assert.rejects(i.install('ll.'),/Native default read-back failed/);
});
test('initializer honors a customized native Structure default instead of overwriting it with chapters',async()=>{
 const {g,s,inv,session}=await setup();g.get(inv.properties.get('structure'))[DEFAULT_CHOICE]=choice(s,inv,'structure','flat');
 const node=g.insert({});await initializeDefaults(g,session,entityUuid(node),s,inv,['publication']);
 assert.equal(node[entityIdent(inv.properties.get('structure'))],choice(s,inv,'structure','flat'));
});
