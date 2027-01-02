import test from 'node:test';
import assert from 'node:assert/strict';
import {outlineReadSnapshot,trackOutlineReads} from '../src/outline-snapshot.js';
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
  return {g,schema,inv,edges,id,field,flat,page,chapter,child,offer,assign};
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

async function slides(){
  const context=await setup();
  const {child,chapter,id}=context;
  const tagged=(parent,key)=>{
    const row=child(parent);
    row['block/tags']=[id(key)];
    return row;
  };
  const slide=tagged(chapter,'slide');
  const group=tagged(slide,'group');
  const browser=tagged(slide,'browser');
  return {...context,tagged,slide,group,browser};
}

test('direct Slide content and ordinary Groups offer the ordered current types without inferring from text',async()=>{
  const {g,slide,group,child,offer,page,field,flat}=await slides();
  const before=g.writes.length;
  for(const parent of [slide,group]){
    const row=child(parent);
    for(const title of ['https://example.org','> test','A paragraph']){
      row['block/title']=title;
      const action=await offer(row);
      assert.equal(action.key,'block');
      assert.deepEqual(action.choices.filter(c=>!c.more).map(c=>c.label),
        ['Text','Group','Quote','Table','Browser','Browser Pane','App Component']);
      assert.deepEqual(action.choices.filter(c=>c.more).map(c=>c.key),
        ['output-note','contents','bibliography','slide-background','block-background']);
    }
    assert.equal(await offer(child(row)),null);
  }
  const row=child(group);
  page[field]=flat;
  assert.equal(await offer(row),null);
  slide.parent=entityId(page);
  assert.equal((await offer(row)).key,'block');
  delete page[field];
  assert.equal(await offer(row),null);
  assert.equal(g.writes.length,before);
});

test('Browser containment allows only panes and groups through nested Groups, even after a partial installation',async()=>{
  const {slide,browser,tagged,child,offer,inv,id}=await slides();
  const group=tagged(tagged(browser,'group'),'group');
  for(const parent of [browser,group]){
    const action=await offer(child(parent));
    assert.equal(action.key,'browser-pane');
    assert.deepEqual(action.choices.map(c=>c.key),['browser-pane','group']);
  }
  assert.equal(await offer(child(tagged(slide,'browser-pane'))),null);
  assert.equal(await offer(child(tagged(browser,'browser'))),null);
  const row=child(group);
  const pane=inv.tags.get('browser-pane');
  inv.tags.delete('browser-pane');
  assert.equal((await offer(row)).key,null);
  assert.deepEqual((await offer(row)).choices.map(c=>c.key),['group']);
  const direct=child(browser);
  inv.tags.delete('group');
  assert.equal(await offer(direct),null);
  inv.tags.set('browser-pane',pane);
  assert.deepEqual((await offer(direct)).choices.map(c=>c.id),[id('browser-pane')]);
});

test('assign only the selected subtype with the installed prefix and preserve content and unrelated tags',async()=>{
  const {slide,child,offer,assign,id}=await slides();
  for(const key of ['block','quote','browser','browser-pane','bibliography']){
    const row=child(slide),detail=child(row);
    row['block/tags']=[9000];
    const action={...await offer(row),key};
    await assign(action);
    assert.deepEqual(row['block/tags'],[9000,id(key)]);
    assert.equal(row['block/title'],'Predictions');
    assert.equal(detail.parent,entityId(row));
    assert.equal(await offer(row),null);
    await assert.rejects(assign(action),/changed/);
  }
});

test('reject stale scopes and substituted choices, even with the same direct parent and Lecture',async()=>{
  const {g,group,slide,browser,child,tagged,offer,assign,inv}=await slides();
  const row=child(group),other=tagged(slide,'group');
  const action={...await offer(row),key:'quote'};
  const before=g.writes.length;
  group.parent=entityId(other);
  await assert.rejects(assign(action),/changed/);
  group.parent=entityId(browser);
  await assert.rejects(assign(action),/changed/);
  await assert.rejects(assign({...await offer(row),key:'quote'}),/changed/);
  group.parent=entityId(slide);
  inv.tags.set('quote',inv.tags.get('table'));
  await assert.rejects(assign(action),/changed/);
  assert.equal(g.writes.length,before);
});

test('ambiguous, unknown, inherited, cyclic or unresolved types and paths fail closed',async()=>{
  const {group,child,offer,edges,id}=await slides();
  const row=child(group);
  edges.push([9000,id('group')]);
  assert.equal(await offer({...row,'block/tags':[9000]}),null);
  assert.equal(await offer({...row,'block/link':42}),null);
  group['block/tags']=[9000];
  assert.equal(await offer(row),null);
  group['block/tags']=[id('browser'),id('group')];
  assert.equal(await offer(row),null);
  group['block/tags']=[id('group')];
  group.parent=[42,{uuid:'unresolved'}];
  assert.equal(await offer(row),null);
  group.parent=entityId(row);
  assert.equal(await offer(row),null);
});

test('700 untyped siblings share parent reads and each tracks the entire path for later moves',async()=>{
  const {g,schema,inv,edges,group,browser,slide,chapter,page,child}=await slides();
  const rows=Array.from({length:700},()=>child(group));
  const before=g.writes.length,pulls=[];
  const revision=()=>outlineReadSnapshot({pull:id=>{pulls.push(id);return g.pull(id);}});
  const reads=revision();
  await Promise.all(rows.map(async row=>{
    const tracked=new Set();
    const action=await structureAction(row,schema,inv,edges,trackOutlineReads(reads,tracked));
    assert.equal(action.key,'block');
    assert.deepEqual([...tracked],[group,slide,chapter,page].map(entityId));
  }));
  assert.deepEqual(pulls,[group,slide,chapter,page].map(entityId));
  group.parent=entityId(browser);
  const moved=await structureAction(rows[0],schema,inv,edges,revision());
  assert.equal(moved.key,'browser-pane');
  assert.equal(g.writes.length,before);
});

test('missing read-back after a subtype write does not repeat the write or remove data',async()=>{
  const {g,slide,child,offer,assign,id}=await slides();
  const row=child(slide);
  const action={...await offer(row),key:'browser'};
  const write=g.addBlockTag.bind(g);
  let writes=0;
  g.addBlockTag=async(...args)=>{
    writes++;
    await write(...args);
    g.block=async()=>null;
  };
  await assert.rejects(assign(action),/verify/);
  assert.equal(writes,1);
  assert.deepEqual(row['block/tags'],[id('browser')]);
  assert.equal(await offer(row),null);
});
