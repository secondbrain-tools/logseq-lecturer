import test from 'node:test';import assert from 'node:assert/strict';
import definition from '../config/schema.js';import {resolveSchema,entityId,entityIdent,entityUuid} from '../src/model.js';
import {MemoryGateway,MemoryStore} from './mock-gateway.js';import {SchemaInstaller} from '../src/installer.js';
import {eventEdits,syncNativeType,nativeTypeKey} from '../src/native-type.js';import {AuthoringController} from '../src/authoring-controller.js';
async function setup(){const g=new MemoryGateway(),s=await resolveSchema(definition),i=new SchemaInstaller(g,s,new MemoryStore());await i.install('ll.');const inv=await i.inventory(),session=await i.session(),selector=s.selectors[0];return{g,s,i,inv,session,selector};}
const value=(s,inv,k)=>entityId(inv.choices.get(s.properties.find(p=>p.key==='block_type').choices.find(c=>c.key===k).uuid));
test('native type choices derive from the actual configured Block descendants',async()=>{
 const {s,selector}=await setup();assert.equal(selector.nativeProperty,'block_type');assert.equal(s.properties.find(p=>p.key==='block_type').choices.length,15);
});
test('sync mirrors the actual tag and leaves unrelated tags and field values intact',async()=>{
 const {g,s,inv,session,selector}=await setup(),p=entityIdent(inv.properties.get('quote_author'));
 const node=g.insert({'block/tags':[entityId(inv.tags.get('quote')),9999],[p]:'Ada'});
 await syncNativeType(g,session,entityUuid(node),s,selector,inv);
 assert.equal(nativeTypeKey(node,s,selector,inv),'quote');assert.ok(node['block/tags'].includes(9999));assert.equal(node[p],'Ada');
});
test('editing the native choice requests a real tag change and preserves all content',async()=>{
 const {g,s,inv,session,selector}=await setup(),p=entityIdent(inv.properties.get('block_type'));
 const node=g.insert({'block/title':'Hello','block/tags':[entityId(inv.tags.get('block')),9999],[p]:value(s,inv,'group')});
 await syncNativeType(g,session,entityUuid(node),s,selector,inv,{direction:'request'});
 assert.deepEqual(new Set(node['block/tags']),new Set([entityId(inv.tags.get('group')),9999]));assert.equal(node['block/title'],'Hello');
});
test('initial mismatched tag choices are not resolved unless an explicit direction is selected',async()=>{
 const {g,s,inv,session,selector}=await setup();const node=g.insert({'block/tags':[entityId(inv.tags.get('group')),entityId(inv.tags.get('quote'))]});
 await assert.rejects(syncNativeType(g,session,entityUuid(node),s,selector,inv),/Multiple Block type/);
});
test('unrecognized custom choices never remove actual tags',async()=>{
 const {g,s,inv,session,selector}=await setup(),node=g.insert({'block/tags':[entityId(inv.tags.get('quote'))],[entityIdent(inv.properties.get('block_type'))]:1234567});
 await assert.rejects(syncNativeType(g,session,entityUuid(node),s,selector,inv,{direction:'request'}),/Unknown Block type/);
 assert.deepEqual(node['block/tags'],[entityId(inv.tags.get('quote'))]);
});
test('event parser responds only to explicit tag/type datoms and ignores title edits',()=>{
 const edits=eventEdits({txData:[[1,'block/title','text',1,true],[2,':block/tags',30,1,true],[2,'plugin.property.logseq-lecturer/logseq_lecturer_block_type',40,1,true]]});
 assert.equal(edits.size,1);assert.equal(edits.get(2).type,true);assert.deepEqual(edits.get(2).addedTags,[30]);assert.equal(eventEdits({blocks:[{uuid:'fake'}]}).size,0);
});
test('new native Lecture tag initializes missing defaults; later ordinary edits do not refill them',async()=>{
 const {g,s,i,inv}=await setup(),node=g.insert({'block/tags':[entityId(inv.tags.get('publication'))]});const logs=[];
 const c=new AuthoringController({gateway:g,installer:i,schema:s,getRuntime:async()=>inv,onMessage:m=>logs.push(m)});
 c.notify({txData:[[entityId(node),'block/tags',entityId(inv.tags.get('publication')),1,true]]});await c.flush();
 assert.ok(node[entityIdent(inv.properties.get('outputs'))]);delete node[entityIdent(inv.properties.get('outputs'))];
 c.notify({txData:[[entityId(node),'block/title','Hello',2,true]]});await c.flush();assert.equal(node[entityIdent(inv.properties.get('outputs'))],undefined);c.dispose();
});
test('automation processes a native type edit but does not run during startup',async()=>{
 const {g,s,i,inv}=await setup(),node=g.insert({'block/tags':[entityId(inv.tags.get('block'))],[entityIdent(inv.properties.get('block_type'))]:value(s,inv,'table')});
 const c=new AuthoringController({gateway:g,installer:i,schema:s,getRuntime:async()=>inv});const before=g.writes.length;await c.flush();assert.equal(g.writes.length,before);
 c.notify({txData:[[entityId(node),entityIdent(inv.properties.get('block_type')),value(s,inv,'table'),1,true]]});await c.flush();
 assert.ok(node['block/tags'].includes(entityId(inv.tags.get('table'))));c.dispose();
});
test('conflicting simultaneous tag and type edit is reported instead of picked arbitrarily',async()=>{
 const {g,s,i,inv}=await setup(),node=g.insert({'block/tags':[entityId(inv.tags.get('quote'))],[entityIdent(inv.properties.get('block_type'))]:value(s,inv,'table')});const messages=[];
 const c=new AuthoringController({gateway:g,installer:i,schema:s,getRuntime:async()=>inv,onMessage:m=>messages.push(m)});
 c.notify({txData:[[entityId(node),'block/tags',entityId(inv.tags.get('quote')),1,true],[entityId(node),entityIdent(inv.properties.get('block_type')),value(s,inv,'table'),1,true]]});await c.flush();
 assert.ok(messages.some(m=>m.includes('disagree')));assert.deepEqual(node['block/tags'],[entityId(inv.tags.get('quote'))]);c.dispose();
});
test('graph invalidation drops queued requests rather than applying them to the next graph',async()=>{
 const {g,s,i,inv}=await setup(),node=g.insert({'block/tags':[entityId(inv.tags.get('publication'))]});
 const c=new AuthoringController({gateway:g,installer:i,schema:s,getRuntime:async()=>inv});c.notify({txData:[[entityId(node),'block/tags',entityId(inv.tags.get('publication')),1,true]]});c.invalidate();await c.flush();assert.equal(node[entityIdent(inv.properties.get('outputs'))],undefined);c.dispose();
});
test('disabled native controls do not mutate graph data',async()=>{
 const {g,s,i,inv}=await setup(),node=g.insert({'block/tags':[entityId(inv.tags.get('publication'))]});const c=new AuthoringController({gateway:g,installer:i,schema:s,getRuntime:async()=>inv,enabled:()=>false});
 c.notify({txData:[[entityId(node),'block/tags',entityId(inv.tags.get('publication')),1,true]]});await c.flush();assert.equal(node[entityIdent(inv.properties.get('outputs'))],undefined);c.dispose();
});
test('other plugins with a similar property suffix cannot trigger Lecturer type changes',()=>{
 assert.equal(eventEdits({txData:[[42,'plugin.property.some-other-app/logseq_lecturer_block_type',99,1,true]]}).size,0);
});
