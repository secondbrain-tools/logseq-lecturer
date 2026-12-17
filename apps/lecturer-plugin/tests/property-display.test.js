import test from 'node:test';
import assert from 'node:assert/strict';
import { labelDecision, emptyVisibilityDecision, renameProperty, setHideEmpty,HIDE_EMPTY } from '../src/property-display.js';
import { MemoryGateway } from './mock-gateway.js';
import { entityUuid,entityIdent } from '../src/model.js';
const spec={key:'outputs',apiKey:'logseq_lecturer_outputs',label:'Outputs',ui:{hideWhenEmpty:true}};
const entity={uuid:'00000000-0000-4000-8000-000000000001',title:'logseq_lecturer_outputs'};
test('technical title becomes a friendly label',()=>assert.equal(labelDecision(spec,entity,null,[]).action,'rename'));
test('manually customized label is preserved',()=>assert.equal(labelDecision(spec,{...entity,title:'Export formats'},'Outputs',[]).action,'preserve'));
test('an explicitly managed previous label can follow a schema label change',()=>assert.equal(labelDecision({...spec,label:'Export formats'},{...entity,title:'Outputs'},'Outputs',[]).action,'rename'));
test('foreign label collision is never merged',()=>assert.equal(labelDecision(spec,entity,null,[{uuid:'other',title:'outputs'}]).action,'conflict'));
test('hide-empty initializes absent metadata but preserves an explicit user change',()=>{
  assert.equal(emptyVisibilityDecision(spec,{},undefined).action,'set');
  assert.equal(emptyVisibilityDecision(spec,{[HIDE_EMPTY]:false},true).action,'preserve');
  assert.equal(emptyVisibilityDecision({...spec,ui:{hideWhenEmpty:false}},{[HIDE_EMPTY]:true},true).action,'set');
});
async function fixture(){const g=new MemoryGateway();const e=await g.createProperty({...spec,type:'default',cardinality:'one'});g.get(e)['block/title']=spec.apiKey;return {g,e,sdk:{Editor:{updateBlock:async(uuid,title)=>{g.get(await g.byUuid(uuid))['block/title']=title;},upsertBlockProperty:async(uuid,key,value)=>{g.get(await g.byUuid(uuid))[key]=value;}}}};}
test('native title repair preserves property UUID and ident',async()=>{const {g,e,sdk}=await fixture();const after=await renameProperty(g,sdk,e,'Outputs');assert.equal(entityIdent(after),entityIdent(e));assert.equal(entityUuid(after),entityUuid(e));});
test('silent rename failure is caught by rereading the property',async()=>{const {g,e,sdk}=await fixture();sdk.Editor.updateBlock=async()=>{};await assert.rejects(renameProperty(g,sdk,e,'Outputs'),/verification failed/);});
test('renaming refuses a collision at write time',async()=>{const {g,e,sdk}=await fixture();g.insert({kind:'property','block/title':'Outputs'});await assert.rejects(renameProperty(g,sdk,e,'Outputs'),/collision/);});
test('identity mutation during rename is not accepted',async()=>{const {g,e,sdk}=await fixture();sdk.Editor.updateBlock=async()=>{g.get(e)['db/ident']='user.property/wrong';g.get(e)['block/title']='Outputs';};await assert.rejects(renameProperty(g,sdk,e,'Outputs'),/verification failed/);});
test('hide-empty uses the native qualified metadata field and is verified',async()=>{const {g,e,sdk}=await fixture();assert.equal((await setHideEmpty(g,sdk,e,true))[HIDE_EMPTY],true);});
test('silent hide-empty write is rejected',async()=>{const {g,e,sdk}=await fixture();sdk.Editor.upsertBlockProperty=async()=>{};await assert.rejects(setHideEmpty(g,sdk,e,true),/did not persist/);});
test('compact native display explicitly sets hide-empty even for formerly visible fields',()=>{
 const p={...spec,ui:{hideWhenEmpty:false}};
 assert.deepEqual(emptyVisibilityDecision(p,{[HIDE_EMPTY]:false},false,{hideEmptyFields:true}),{action:'set',value:true});
 assert.equal(emptyVisibilityDecision(spec,{[HIDE_EMPTY]:false},undefined).action,'preserve');
 assert.deepEqual(emptyVisibilityDecision(spec,{[HIDE_EMPTY]:false},undefined,{newProperty:true}),{action:'set',value:true});
});
