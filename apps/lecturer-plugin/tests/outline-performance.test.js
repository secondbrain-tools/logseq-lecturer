import test from 'node:test';
import assert from 'node:assert/strict';
import {OutlineControls} from '../src/outline-controls.js';
import {outlineReadSnapshot,mapOutlineModels} from '../src/outline-snapshot.js';
import {LogseqGateway} from '../src/api.js';
const uuid=i=>`11111111-1111-4111-8111-${String(i).padStart(12,'0')}`;
test('UUID block reads are deduplicated, bounded and validated before querying',async()=>{
  const calls=[],gateway=new LogseqGateway({DB:{datascriptQuery:async(...args)=>{calls.push(args);return [[{id:calls.length}]];}}});
  assert.deepEqual(await gateway.blocks([]),[]);
  await assert.rejects(gateway.blocks([uuid(1),'bad UUID']),/Invalid entity UUID/);
  assert.equal(calls.length,0);
  assert.equal((await gateway.blocks([...Array.from({length:205},(_,i)=>uuid(i)),uuid(0)])).length,3);
  assert.deepEqual(calls.map(c=>[...c[1].matchAll(/#uuid/g)].length),[100,100,5]);
  assert.match(calls[0][0],/:in \$ \[\?uuid \.\.\.\]/);
});
test('one refresh shares in-flight reads; the next refresh rereads native changes',async()=>{
  let calls=0,value='before';const gateway={taggedNodes:async()=>{calls++;return [value];}};
  const reads=outlineReadSnapshot(gateway);
  assert.deepEqual(await Promise.all(Array.from({length:40},()=>reads.taggedNodes([10]))),Array.from({length:40},()=>['before']));
  assert.equal(calls,1);value='after';
  assert.deepEqual(await outlineReadSnapshot(gateway).taggedNodes([10]),['after']);assert.equal(calls,2);
});
test('model reads have bounded concurrency and preserve result order',async()=>{
  let active=0,max=0;
  const results=await mapOutlineModels(Array.from({length:40},(_,i)=>i),async i=>{active++;max=Math.max(max,active);await new Promise(r=>setImmediate(r));active--;return i;});
  assert.equal(max,8);assert.deepEqual(results,Array.from({length:40},(_,i)=>i));
});
function fixture(count=100){
  const hosts=Array.from({length:count},(_,i)=>({isConnected:true,getAttribute:()=>uuid(i),closest:()=>null,contains:()=>true}));
  const tag={id:10,uuid:uuid(999),'block/title':'Test'};
  const inv={tags:new Map([['test',tag]]),properties:new Map(),choices:new Map()};
  const schema={tags:[{key:'test',parents:[],properties:[]}],properties:[],selectors:[]};
  const calls={graph:0,blocks:0,block:0,mount:0,pullMany:0};let graph='a';
  const gateway={graphToken:async()=>{calls.graph++;return graph;},parentEdges:async()=>[],allProperties:async()=>[],pullMany:async()=>{calls.pullMany++;return [tag];},
    blocks:async ids=>{calls.blocks++;return ids.map(uuid=>({uuid,'block/tags':[10]}));},block:async()=>{calls.block++;throw new Error('serial block read');}};
  const c=new OutlineControls({gateway,schema,installer:{busy:false},getRuntime:async()=>inv,settings:()=>({inlineControls:true,nativeStructuralTags:[]}),hostDocument:{querySelectorAll:()=>hosts}});
  c.guides={refresh(){},clear(){}};c.mount=(host,model,graph)=>{calls.mount++;return {host,model,graph,uuid:model.uuid,root:{isConnected:true}};};c.render=()=>{};c.hideDuplicates=()=>{};
  return {c,calls,gateway,setGraph:g=>{graph=g;}};
}
test('100 outline hosts use one block batch and two graph checks',async()=>{
  const {c,calls}=fixture();await c.refresh();assert.equal(c.lastError,undefined);
  assert.equal(calls.mount,100);assert.equal(calls.blocks,1);assert.equal(calls.block,0);assert.equal(calls.graph,2);
});
test('a graph switch during the batch cannot commit old controls',async()=>{
  const {c,calls,gateway,setGraph}=fixture();const original=gateway.blocks;
  gateway.blocks=async ids=>{const result=await original(ids);setGraph('b');return result;};
  await c.refresh();assert.equal(calls.mount,0);
});
test('invalidation while the final graph read is pending prevents a stale commit',async()=>{
  const {c,calls,gateway}=fixture();gateway.graphToken=async()=>{if(++calls.graph===2)c.generation++;return 'a';};
  await c.refresh();assert.equal(calls.mount,0);
});
test('DOM remount keeps the existing editor and dirty draft without database reads',()=>{
  const {c,calls}=fixture(0);let attached;
  const host={isConnected:true,getAttribute:()=>uuid(1),contains:()=>false,closest:()=>null};
  const root={},state={host,root,uuid:uuid(1),graph:'a',revision:c.revision,dirty:true,drafts:new Map([['title','unsaved']])};c.states.set(host,state);
  c.remove=()=>{};c.attachRoot=(h,r)=>{attached=[h,r];};c.snapshot={value:{graph:'a',labels:new Map()}};
  c.scheduleDOM(new Set([host]));assert.deepEqual(attached,[host,root]);assert.equal(state.drafts.get('title'),'unsaved');assert.equal(calls.graph,0);
  attached=null;host.getAttribute=()=>uuid(2);c.scheduleDOM(new Set([host]));assert.equal(attached,null);clearTimeout(c.domTimer);
});
test('a contextual ribbon keeps its Block action on a replacement row without another read',async()=>{
  const {c,calls}=fixture(1);
  const [host]=c.doc.querySelectorAll();
  await c.refresh();
  const entry=c.modelCache.get(uuid(0)),state=c.states.get(host);
  entry.action={uuid:entry.uuid,key:'block'};
  entry.model.context={kind:'contextual'};
  const received=[];
  c.syncTagButton=(host,entry)=>received.push([host,entry.action]);
  c.scheduleDOM(new Set([host]));
  assert.deepEqual(received,[[host,entry.action]]);
  await c.refresh();
  assert.deepEqual(received,[[host,entry.action],[host,entry.action]]);
  assert.equal(c.states.get(host),state);
  assert.equal(calls.blocks,1);
  assert.equal(calls.mount,1);
});

test('a replaced row with a cached tag action is rediscovered even without a ribbon',async()=>{
  const {c,calls}=fixture(2);
  const [eligible,plain]=c.doc.querySelectorAll();
  await c.readSnapshot();
  const action={uuid:uuid(0),key:'chapter'};
  c.modelCache.set(uuid(0),{uuid:uuid(0),model:null,action});
  c.modelCache.set(uuid(1),{uuid:uuid(1),model:null});
  const received=[];
  c.syncTagButton=(host,entry)=>received.push([host,entry.action]);
  c.scheduleDOM(new Set([eligible,plain]));
  clearTimeout(c.domTimer);
  assert.deepEqual([...c.pendingHosts],[eligible]);
  await c.refresh(false);
  assert.deepEqual(received,[[eligible,action]]);
  assert.equal(calls.blocks,0);
});
test('a pending tag follows the block across remounts, including after 30 seconds',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const {c}=fixture(0);
  c.settings=()=>({inlineControls:true,outlineMode:'minimal'});
  c.doc.createElementNS=()=>({setAttribute(){},append(){}});
  c.doc.createElement=()=>({
    isConnected:true,attrs:{},
    setAttribute(k,v){this.attrs[k]=v;},
    toggleAttribute(k,on){if(on)this.attrs[k]='';else delete this.attrs[k];},
    append(icon,label){this.textContent=label;},
    addEventListener(type,fn){if(type==='click')this.click=()=>fn({stopPropagation(){}});},
    remove(){this.isConnected=false;}
  });
  const mount=(id=0,graph='a',key='slide',fromDOM=false)=>{
    const host={isConnected:true,getAttribute:()=>uuid(id),closest:()=>null,querySelector:()=>({append(){}})};
    if(fromDOM)c.scheduleDOM(new Set([host]));
    else c.syncTagButton(host,{uuid:uuid(id),action:{uuid:uuid(id),key}},graph);
    return c.tagButtons.get(host);
  };
  const requests=[];
  c.assignTag=action=>new Promise(resolve=>requests.push({action,resolve}));
  const original=mount(),copy=mount(),sibling=mount(1),otherGraph=mount(0,'b');
  const save=original.click();
  assert.equal(original.attrs['aria-busy'],'true');
  assert.equal(copy.disabled,true);
  assert.equal(sibling.disabled,false);
  assert.equal(otherGraph.disabled,false);
  t.mock.timers.tick(29_999);
  c.clearTagButtons();
  c.lastGraph='a';
  c.installer.busy=true;
  c.dataChanged();
  const remount=()=>mount(0,'a','slide',true);
  const replacement=remount();
  assert.equal(replacement.title,'Setting as Slide…');
  assert.equal(replacement.disabled,true);
  t.mock.timers.tick(1);
  assert.ok('data-slow' in replacement.attrs);
  const late=remount();
  assert.ok('data-slow' in late.attrs);
  await late.click();
  assert.equal(requests.length,1);
  c.tagAssigned(requests[0].action);
  assert.equal(replacement.isConnected,false);
  assert.equal(late.isConnected,false);
  assert.equal(remount(),undefined,'a replaced row cannot restore the offer during Start values');
  assert.equal(mount(),undefined,'a stale read cannot restore the offer during Start values');
  c.installer.busy=false;
  requests[0].resolve();
  await save;
  assert.equal(c.pendingTags.size,0);

  const chapter=mount(2,'a','chapter');
  const failed=chapter.click();
  assert.equal(chapter.title,'Setting as Chapter…');
  // The host reports failures and returns without the verified tag callback.
  requests[1].resolve();
  await failed;
  assert.equal(chapter.disabled,false);
  assert.equal(chapter.title,'Set as Chapter');
  const retry=chapter.click();
  assert.equal(requests.length,3);
  requests[2].resolve();
  await retry;
  t.mock.timers.tick(30_000);
  assert.equal(chapter.attrs['aria-busy'],'false');
  const block=mount(3,'a','block');
  const tagging=block.click();
  assert.equal(block.title,'Setting as Block…');
  t.mock.timers.tick(30_000);
  assert.ok('data-slow' in block.attrs);
  await block.click();
  assert.equal(requests.length,4);
  c.tagAssigned(requests[3].action);
  requests[3].resolve();
  await tagging;
  assert.equal(block.isConnected,false);
  const uncertain=mount(4,'a','block');
  c.assignTag=async()=>false;
  await uncertain.click();
  assert.equal(uncertain.isConnected,false,'an unverified save requires fresh native discovery');
  assert.equal(c.pendingTags.size,0);
  assert.equal(mount(4,'a','block').disabled,false);
});
test('a DOM change has its own urgent queue without postponing a pending data refresh',()=>{
  const {c}=fixture(1);
  try{c.schedule();const slow=c.timer;c.scheduleDOM();assert.ok(c.domTimer);assert.equal(c.timer,slow);}finally{clearTimeout(c.timer);clearTimeout(c.domTimer);}
});
test('DOM waves read only newly revealed identities and share the schema snapshot',async()=>{
  const {c,calls}=fixture(4);await c.refresh();const reads={...calls};
  await c.refresh();assert.equal(calls.blocks,reads.blocks);assert.equal(calls.pullMany,reads.pullMany);
  c.dataChanged();await c.refresh();assert.equal(calls.blocks,reads.blocks+1);assert.ok(calls.pullMany>reads.pullMany);
});
test('a new DOM wave can commit while an earlier node read is pending',async()=>{
  const {c,calls,gateway}=fixture(1);const first=c.doc.querySelectorAll()[0];let release;
  const original=gateway.blocks;gateway.blocks=ids=>ids.includes(uuid(0))?new Promise(r=>{release=()=>original(ids).then(r);}):original(ids);
  const slow=c.refresh();while(!release)await new Promise(r=>setImmediate(r));
  const child={...first,getAttribute:()=>uuid(50)};c.pendingHosts.add(child);
  await c.refresh(false);assert.ok(c.states.has(child));assert.equal(calls.mount,1);assert.equal(c.states.has(first),false);
  release();await slow;assert.equal(calls.mount,2);
});
test('data changes during a pending model read prevent a stale commit',async()=>{
  const {c,calls,gateway}=fixture(1);let release;const original=gateway.blocks;
  gateway.blocks=ids=>new Promise(r=>{release=()=>original(ids).then(r);});
  const pending=c.refresh();while(!release)await new Promise(r=>setImmediate(r));
  c.dataChanged();release();await pending;assert.equal(calls.mount,0);assert.equal(c.modelCache.size,0);
});
test('failed graph verification preserves native fields and retries on another refresh',async()=>{
  const {c,calls,gateway}=fixture(1);const graph=gateway.graphToken;let reads=0;
  gateway.graphToken=async()=>{if(++reads===2)throw new Error('graph unavailable');return graph();};
  await c.refresh();assert.equal(calls.mount,0);assert.equal(c.commitQueue.length,0);
  await c.refresh();assert.equal(calls.mount,1);
});

test('contextual siblings share ancestor reads while a new revision sees moves',async()=>{
 const {resolveFormattingContext}=await import('../src/formatting-context.js');
 let calls=0,parent=10;const slide={'db/id':10,'block/tags':[1]},container={'db/id':11,'block/parent':10};
 const gateway={pull:async id=>{calls++;return id===10?slide:{...container,'block/parent':parent};}};
 const inv={tags:new Map([['slide',{'db/id':1}]])},reads=outlineReadSnapshot(gateway);
 const results=await Promise.all(Array.from({length:40},(_,i)=>resolveFormattingContext({'db/id':20+i,'block/parent':11},inv,[],reads)));
 assert.ok(results.every(r=>r.kind==='contextual'));assert.equal(calls,2);
 parent=null;assert.equal((await resolveFormattingContext({'db/id':20,'block/parent':11},inv,[],outlineReadSnapshot(gateway))).kind,'unavailable');
});
test('a block read that fails while Logseq is busy is not kept and is repeated later',async()=>{
  // todo.md P7: a timeout is not the answer for the block; the controls retry with a growing delay.
  const {c,calls,gateway}=fixture(3);const original=gateway.blocks;let busy=true;
  gateway.blocks=async ids=>{if(busy)throw new Error('DB.datascriptQuery did not respond within 8000 ms. The UI remains available; check Diagnostics.');return original(ids);};
  c.onMessage=()=>{};
  await c.refresh();
  assert.equal(calls.mount,0);assert.equal(c.modelCache.size,0);
  assert.ok(c.timer,'a repeated read is scheduled');const first=c.timerDue-Date.now();clearTimeout(c.timer);c.timer=null;
  await c.refresh();const second=c.timerDue-Date.now();clearTimeout(c.timer);c.timer=null;
  assert.ok(second>first,`the delay grows: ${first} ms, then ${second} ms`);
  busy=false;await c.refresh();
  assert.equal(calls.mount,3);assert.equal(c.timer,null);
});
test('repeated reads stop after the last delay and another error is not repeated',async()=>{
  const {c,gateway}=fixture(1);c.onMessage=()=>{};
  gateway.blocks=async()=>{throw new Error('DB.datascriptQuery did not respond within 8000 ms.');};
  let scheduled=0;
  for(let i=0;i<10;i++){await c.refresh();if(c.timer){scheduled++;clearTimeout(c.timer);c.timer=null;}}
  assert.ok(scheduled>0&&scheduled<10,`bounded: ${scheduled} of 10 failures scheduled a repeat`);
  // A change of the graph or a setting starts new repetitions.
  c.dataChanged();await c.refresh();assert.ok(c.timer,'repeats again after a data change');clearTimeout(c.timer);c.timer=null;
  const other=fixture(1);other.c.onMessage=()=>{};
  other.gateway.blocks=async()=>{throw new Error('Permission denied');};
  await other.c.refresh();assert.equal(other.c.timer,null);
});

test('an edit burst shares a bounded trailing read including DOM mutations',t=>{
  const {c}=fixture(1);
  let now=100;
  t.mock.method(Date,'now',()=>now);
  try{
    c.scheduleDOM();assert.ok(c.domTimer);
    for(now of [100,500,900,1300,1500]){
      c.dataChanged();c.scheduleEdit();c.scheduleDOM();
      assert.equal(c.timerDue,Math.min(now+500,1600));
      assert.equal(c.domTimer,null);
    }
    assert.equal(c.revision,5);
    assert.equal(c.pendingHosts.size,1);
  }finally{clearTimeout(c.timer);clearTimeout(c.domTimer);}
});

test('visible parent rows satisfy pulls only for the current outline revision',async()=>{
  let calls=0;
  const gateway={pull:async id=>({id,title:'new '+(++calls)})};
  const reads=outlineReadSnapshot(gateway);
  reads.rememberBlocks([{'db/id':3,title:'visible'}]);
  assert.equal((await reads.pull(3)).title,'visible');
  assert.equal((await outlineReadSnapshot(gateway).pull(3)).title,'new 1');
});
