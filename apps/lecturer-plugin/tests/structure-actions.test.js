import test from 'node:test';
import assert from 'node:assert/strict';
import definition from '../config/schema.js';
import {entityId,entityIdent,entityUuid,resolveSchema} from '../src/model.js';
import {structureAction,assignStructureTag} from '../src/structure-actions.js';
import {MemoryGateway,MemoryStore} from './mock-gateway.js';
import {SchemaInstaller} from '../src/installer.js';

async function setup(){
  const g=new MemoryGateway(),schema=await resolveSchema(definition);
  const installer=new SchemaInstaller(g,schema,new MemoryStore());
  await installer.install('teach.');
  const inv=await installer.inventory(),edges=await g.parentEdges();
  const id=key=>entityId(inv.tags.get(key));
  const field=entityIdent(inv.properties.get('structure'));
  const flat=entityId(inv.choices.get(schema.properties.find(p=>p.key==='structure').choices.find(c=>c.key==='flat').uuid));
  const page=g.insert({name:'two dice','block/tags':[id('publication')]});
  const chapter=g.insert({parent:entityId(page),'block/tags':[id('chapter')]});
  const child=parent=>g.insert({parent:entityId(parent),'block/title':'Predictions'});
  const offer=(node,isPage=false)=>structureAction(node,schema,inv,edges,g,isPage);
  const assign=async action=>assignStructureTag({graph:g.token,...action},schema,inv,g,await installer.session());
  return {g,inv,edges,id,field,flat,page,chapter,child,offer,assign};
}

test('direct structure decisions never tag descendants or rely on indentation or tag names',async()=>{
  const {g,inv,edges,id,page,chapter,child,field,flat,offer}=await setup();
  const heading=child(page),title=child(chapter),text=child(title);
  const before=g.writes.length;
  assert.equal((await offer(heading)).key,'chapter');
  assert.equal((await offer(title)).key,'slide');
  assert.equal(await offer(text),null);
  assert.equal(await offer(chapter),null);
  assert.equal(await offer(page,true),null);
  assert.equal(await offer({...heading,'block/link':123}),null);
  assert.equal(await offer({...heading,'db/ident':'logseq.class/Tag'}),null);
  assert.equal(await offer({...heading,'block/parent':[entityId(page),entityId(chapter)]}),null);
  assert.equal(await offer({...heading,'block/parent':[entityId(page),{uuid:'unresolved'}]}),null);
  assert.equal(await offer(child(g.insert({'block/tags':[id('chapter'),id('publication')]}))),null);
  edges.push([9000,id('slide')]);
  assert.equal(await offer({...heading,'block/tags':[9000]}),null);
  page[field]=flat;
  assert.equal((await offer(heading)).key,'slide');
  page[field]=[flat,{uuid:'unresolved'}];
  assert.equal(await offer(heading),null);
  page[field]=flat;
  assert.equal(await offer(title),null);
  inv.tags.delete('slide');
  assert.equal(await offer(heading),null);
  page[field]=9999;
  assert.equal(await offer(heading),null);
  page[field]=entityId(g.insert({'db/ident':'logseq.property/empty-placeholder'}));
  assert.equal((await offer(heading)).key,'chapter');
  assert.equal(g.writes.length,before);
});

test('a Chapter moved to another Lecture invalidates the child action even if the role is unchanged',async()=>{
  const {g,chapter,child,id,offer,assign}=await setup();
  const action=await offer(child(chapter));
  chapter.parent=entityId(g.insert({name:'second','block/tags':[id('publication')]}));
  const before=g.writes.length;
  await assert.rejects(assign(action),/changed/);
  assert.equal(g.writes.length,before);
});

test('refuse stale page, graph, parent, mode, or newly assigned type before writing',async()=>{
  const {g,page,chapter,child,field,flat,offer,assign,id}=await setup();
  const heading=child(page),before=g.writes.length;
  const action=await offer(heading);
  await assert.rejects(assign({...action,graph:'other'}),/Graph changed/);
  heading.parent=[entityId(page),{uuid:'unresolved'}];
  await assert.rejects(assign(action),/changed/);
  heading.parent=entityId(chapter);
  await assert.rejects(assign(action),/changed/);
  heading.parent=entityId(page);
  page[field]=flat;
  await assert.rejects(assign(action),/changed/);
  delete page[field];
  heading['block/tags']=[id('block')];
  await assert.rejects(assign(action),/changed/);
  const other=g.insert({name:'different'});
  g.currentPageUuid=async()=>entityUuid(page);
  await assert.rejects(assign(await offer(other,true)),/changed/);
  assert.equal(g.writes.length,before);
});

test('add one installed tag, preserve unrelated tags and reject missing read-back',async()=>{
  const {g,page,chapter,child,id,offer,assign}=await setup();
  const row=child(page);
  row['block/tags']=[9000];
  const action=await offer(row);
  await assign(action);
  assert.deepEqual(row['block/tags'],[9000,id('chapter')]);
  assert.equal(row['block/title'],'Predictions');
  await assert.rejects(assign(action),/changed/);
  g.addBlockTag=async()=>{};
  await assert.rejects(assign(await offer(child(chapter))),/verify/);
});
