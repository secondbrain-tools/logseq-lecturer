import test from 'node:test';import assert from 'node:assert/strict';
import definition from '../config/schema.js';
import {resolveSchema,entityId,entityIdent,entityUuid} from '../src/model.js';
import {MemoryGateway,MemoryStore} from './mock-gateway.js';import {SchemaInstaller} from '../src/installer.js';
import {AuthoringController} from '../src/authoring-controller.js';
import {initializeDefaults} from '../src/authoring-defaults.js';
import {assignStructureTag,structureAction} from '../src/structure-actions.js';
import {authoringSnapshot,snapshotEdit,changedSnapshotIds} from '../src/authoring-changes.js';
async function setup(options={}){
 const g=new MemoryGateway(),s=await resolveSchema(definition),i=new SchemaInstaller(g,s,new MemoryStore());await i.install('ll.');const inv=await i.inventory(),logs=[];
 const c=new AuthoringController({gateway:g,installer:i,schema:s,getRuntime:async()=>inv,onMessage:m=>logs.push(m),...options});
 const prop=k=>entityIdent(inv.properties.get(k)),tag=k=>entityId(inv.tags.get(k)),choice=(p,k)=>entityId(inv.choices.get(s.properties.find(x=>x.key===p).choices.find(x=>x.key===k).uuid));
 const emit=async node=>{c.notify({txData:[],blocks:[{id:entityId(node),uuid:entityUuid(node)}]});await c.flush();};
 return {g,s,i,inv,c,logs,prop,tag,choice,emit};
}
test('snapshot IDs accept raw/SDK page identities without relying on property serialization',()=>{
 assert.deepEqual(changedSnapshotIds({txData:[],blocks:[{id:12,uuid:'a'},{'db/id':13},{id:12},{}]}),[12,13]);
 assert.deepEqual(changedSnapshotIds({blocks:[{id:12}]}),[12]);assert.deepEqual(changedSnapshotIds({txData:[[1,'block/tags',4,1,true]],blocks:[{id:12}]}),[]);
});
test('snapshot deltas compare memberships, not ordering or title text',()=>{
 const inv={properties:new Map()},a={'db/id':1,'block/uuid':'node','block/tags':[9,4]},b={...a,'block/title':'New','block/tags':[4,9]};
 assert.deepEqual(snapshotEdit(authoringSnapshot(a,inv),authoringSnapshot(b,inv)),{id:1,tags:false,type:false,addedTags:[]});
 assert.deepEqual(snapshotEdit(authoringSnapshot(a,inv),authoringSnapshot({...b,'block/tags':[9,7]},inv)).addedTags,[7]);
});
test('a new page tag initializes source defaults with empty txData',async t=>{
 const {g,c,prop,tag,choice,emit}=await setup();t.after(()=>c.dispose());await c.prime();const n=g.insert({kind:'page','block/title':'New publication','block/tags':[tag('publication')]});await emit(n);
 assert.deepEqual(n[prop('outputs')],[choice('outputs','presentation'),choice('outputs','document')]);assert.equal(n[prop('structure')],choice('structure','chapters'));assert.equal(n[prop('date_mode')],choice('date_mode','generation'));
});
test('priming and revisiting existing empty publications are read-only',async t=>{
 const {g,c,prop,tag,emit}=await setup();t.after(()=>c.dispose());const n=g.insert({'block/tags':[tag('publication')]});const before=g.writes.length;await c.prime();await emit(n);
 assert.equal(g.writes.length,before);assert.equal(n[prop('outputs')],undefined);
});
test('clearing defaults is not undone by a subsequent changed-node event',async t=>{
 const {g,c,prop,tag,emit}=await setup();t.after(()=>c.dispose());await c.prime();const n=g.insert({'block/tags':[tag('publication')]});await emit(n);
 delete n[prop('outputs')];await emit(n);n['block/title']='Renamed';await emit(n);assert.equal(n[prop('outputs')],undefined);
});
test('one verified Slide addition initializes once across queued snapshots and delayed datoms',async t=>{
  const {g,c,i,s,inv,prop,tag,choice,emit}=await setup();
  t.after(()=>c.dispose());
  const lecture=g.insert({'block/tags':[tag('publication')]});
  const chapter=g.insert({'block/parent':entityId(lecture),'block/order':'a','block/tags':[tag('chapter')]});
  const slide=g.insert({'block/parent':entityId(chapter),'block/order':'b'});
  const other=g.insert({});
  await c.prime();
  let scans=0;
  const tagged=g.taggedNodes.bind(g);
  g.taggedNodes=ids=>{scans++;return tagged(ids);};
  const id=entityId(slide),tagId=tag('slide'),field=prop('slide_type');
  const action=await structureAction(slide,s,inv,await g.parentEdges(),g);
  await i.exclusive(async()=>{
    const session=await i.session();
    const after=await assignStructureTag({...action,graph:session.token},s,inv,g,session);
    c.notify({blocks:[{id}],txData:[]});
    c.acknowledgeTag(after,inv.tags.get('slide'),session.token);
    await initializeDefaults(g,session,action.uuid,s,inv,['slide']);
    assert.equal(slide[field],choice('slide_type','title'));
    delete slide[field];
    other['block/tags']=[tag('publication')];
    c.notify({blocks:[{id},{id:entityId(other)}],txData:[]});
  });
  await c.flush();
  c.notify({txData:[[id,'block/tags',tagId,1,true]]});
  await c.flush();
  assert.equal(slide[field],undefined);
  assert.equal(scans,1);
  assert.ok(other[prop('outputs')]);
  // Only the assigned tag is acknowledged, even on a shared entity.
  const observed=[];
  c.onTagged=event=>observed.push(event);
  slide['block/tags'].push(tag('source'));
  c.notify({txData:[[id,'block/tags',tagId,1,true],[id,'block/tags',tag('source'),1,true]]});
  await c.flush();
  assert.equal(observed.length,1);
  assert.ok(observed[0].tagKeys.includes('source'));
  assert.ok(!observed[0].tagKeys.includes('slide'));
  slide['block/tags']=[tagId];
  await emit(slide);
  // A fresh manual addition is independent even if removal and re-addition
  // are batched together before the controller next reads the node.
  c.notify({txData:[[id,'block/tags',tagId,2,false],[id,'block/tags',tagId,3,true]]});
  await c.flush();
  assert.equal(slide[field],choice('slide_type','title'));
  assert.equal(scans,2);
  slide['block/tags']=[];
  delete slide[field];
  await emit(slide);
  slide['block/tags']=[tagId];
  await emit(slide);
  assert.equal(scans,3);
});
test('page start values honor graph preferences and preserve explicit values',async t=>{
 const {g,c,prop,tag,choice,emit}=await setup({getDefaultSettings:()=>({publication:{outputs:['document'],author:'Default author'}})});t.after(()=>c.dispose());await c.prime();
 const n=g.insert({'block/tags':[tag('publication')],[prop('author')]:'User author'});await emit(n);assert.deepEqual(n[prop('outputs')],[choice('outputs','document')]);assert.equal(n[prop('author')],'User author');
});
test('No start value and explicit output selections survive new page tagging',async t=>{
 const {g,c,prop,tag,choice,emit}=await setup({getDefaultSettings:()=>({publication:{outputs:null}})});t.after(()=>c.dispose());await c.prime();
 const a=g.insert({'block/tags':[tag('publication')]}),b=g.insert({'block/tags':[tag('publication')],[prop('outputs')]:[choice('outputs','presentation')]});await emit(a);await emit(b);
 assert.equal(a[prop('outputs')],undefined);assert.deepEqual(b[prop('outputs')],[choice('outputs','presentation')]);
});
test('native empty-placeholder references are filled on a proven new tag',async t=>{
 const {g,c,prop,tag,choice,emit}=await setup();t.after(()=>c.dispose());await c.prime();const empty=g.insert({'db/ident':'logseq.property/empty-placeholder'});
 const n=g.insert({'block/tags':[tag('publication')],[prop('outputs')]:[entityId(empty)]});await emit(n);assert.deepEqual(n[prop('outputs')],[choice('outputs','presentation'),choice('outputs','document')]);
});
test('native Block type requests work with snapshot-only events',async t=>{
 const {g,c,prop,tag,choice,emit}=await setup();t.after(()=>c.dispose());await c.prime();const n=g.insert({'block/tags':[tag('block'),9999]});await emit(n);
 assert.equal(n[prop('block_type')],choice('block_type','block'));n[prop('block_type')]=choice('block_type','group');await emit(n);
 assert.deepEqual(new Set(n['block/tags']),new Set([tag('group'),9999]));const writes=g.writes.length;await emit(n);assert.equal(g.writes.length,writes);
});
test('native tag change updates the type projection without treating it as an opposing request',async t=>{
 const {g,c,prop,tag,choice,emit}=await setup();t.after(()=>c.dispose());await c.prime();const n=g.insert({'block/tags':[tag('block')]});await emit(n);n['block/tags']=[tag('quote')];await emit(n);
 assert.equal(n[prop('block_type')],choice('block_type','quote'));
});
test('a simultaneous conflicting tag/type change stops instead of selecting arbitrarily',async t=>{
 const {g,c,prop,tag,choice,emit,logs}=await setup();t.after(()=>c.dispose());await c.prime();const n=g.insert({'block/tags':[tag('block')]});await emit(n);
 n['block/tags']=[tag('quote')];n[prop('block_type')]=choice('block_type','group');await emit(n);assert.ok(logs.some(x=>x.includes('disagree')));assert.deepEqual(n['block/tags'],[tag('quote')]);
});
test('snapshot events queued during an unrelated Lecturer operation are not lost',async t=>{
 const {g,c,i,prop,tag,emit}=await setup();t.after(()=>c.dispose());await c.prime();const n=g.insert({'block/tags':[tag('publication')]});i.busy=true;await emit(n);assert.equal(n[prop('outputs')],undefined);
 i.busy=false;await c.flush();assert.ok(n[prop('outputs')]);
});
test('a queued tag removed before processing does not set defaults',async t=>{
 const {g,c,prop,tag}=await setup();t.after(()=>c.dispose());await c.prime();const n=g.insert({'block/tags':[tag('publication')]});c.notify({blocks:[{id:entityId(n)}],txData:[]});n['block/tags']=[];await c.flush();assert.equal(n[prop('outputs')],undefined);
});
test('a deleted queued page is not recreated',async t=>{
 const {g,c,tag}=await setup();t.after(()=>c.dispose());await c.prime();const n=g.insert({'block/tags':[tag('publication')]});c.notify({blocks:[{id:entityId(n)}],txData:[]});g.entities.delete(entityId(n));const before=g.writes.length;await c.flush();assert.equal(g.writes.length,before);
});
test('graph invalidation clears snapshot history and queued authoring work',async t=>{
 const {g,c,prop,tag}=await setup();t.after(()=>c.dispose());await c.prime();const n=g.insert({'block/tags':[tag('publication')]});c.notify({blocks:[{id:entityId(n)}],txData:[]});c.invalidate();await c.flush();assert.equal(n[prop('outputs')],undefined);assert.equal(c.snapshots.size,0);
});
test('events before the read-only baseline do not backfill ambiguous existing pages',async t=>{
 const {g,c,prop,tag,emit}=await setup();t.after(()=>c.dispose());const n=g.insert({'block/tags':[tag('publication')]});await emit(n);assert.equal(n[prop('outputs')],undefined);
});
test('disabled controls ignore snapshot events and baseline does not write',async t=>{
 const {g,c,prop,tag,emit}=await setup({enabled:()=>false});t.after(()=>c.dispose());const n=g.insert({'block/tags':[tag('publication')]});assert.equal(await c.prime(),false);await emit(n);assert.equal(n[prop('outputs')],undefined);
});
test('schema and choice entities never receive authoring defaults',async t=>{
 const {g,c,inv,prop,tag,emit}=await setup();t.after(()=>c.dispose());await c.prime();const n=g.get(inv.tags.get('chapter'));n['block/tags']=[tag('publication')];const before=g.writes.length;await emit(n);assert.equal(n[prop('outputs')],undefined);assert.equal(g.writes.length,before);
});
test('multiple prime calls reuse the read-only baseline instead of losing edit history',async t=>{
 const {g,c,prop,tag,emit}=await setup();t.after(()=>c.dispose());await c.prime();const n=g.insert({'block/tags':[tag('publication')]});await c.prime();await emit(n);assert.ok(n[prop('outputs')]);
});

test('title edits keep the incoming refresh and skip tag hierarchy and write readback', async t=>{
 let refreshes=0;
 const {g,c,emit,tag}=await setup({onComplete:()=>refreshes++});
 t.after(()=>c.dispose());
 const n=g.insert({'block/tags':[tag('publication')]});
 await c.prime();
 const edges=t.mock.method(g,'parentEdges'), block=t.mock.method(g,'block');
 n['block/title']='Changed text';
 await emit(n);
 assert.equal(refreshes,0);
 assert.equal(edges.mock.callCount(),0);
 assert.equal(block.mock.callCount(),0);
 n['block/tags']=[];
 await emit(n);
 assert.equal(refreshes,1);
 assert.equal(edges.mock.callCount(),1);
 assert.ok(block.mock.callCount()>0);
});
