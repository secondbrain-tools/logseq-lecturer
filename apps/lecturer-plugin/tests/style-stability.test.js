import test from 'node:test';
import assert from 'node:assert/strict';
import definition from '../config/schema.js';
import styles from '../config/styles.js';
import {resolveSchema} from '../src/model.js';
import {StyleController,compileCss} from '../src/style-engine.js';
const schema=await resolveSchema(definition);
const uuid='11111111-1111-5111-8111-111111111111';
const other='22222222-2222-5222-8222-222222222222';
function fixture(){
 const calls=[],status=[];
 const state={busy:false,graph:'a',enabled:true,readError:false,raw:[{uuid,'block/tags':[10]}]};
 const inv={tags:new Map([['slide',{id:10}]]),properties:new Map(),choices:new Map()};
 const gateway={graphToken:async()=>state.graph,parentEdges:async()=>[],taggedNodes:async()=>{if(state.readError)throw new Error('temporary read failure');return state.raw;},pullMany:async()=>[]};
 const c=new StyleController({provideStyle:s=>calls.push(s.style)},gateway,schema,styles,async()=>inv,()=>({enableStyles:state.enabled}),s=>status.push(s),{isBusy:()=>state.busy});
 return{c,state,calls,inv,gateway,status};
}
test('busy authoring work preserves existing CSS and schedules a later refresh',async()=>{
 const{c,state,calls}=fixture();try{await c.refresh();const before=calls.at(-1);state.busy=true;await c.refresh();assert.equal(calls.length,1);assert.equal(calls.at(-1),before);assert.ok(c.timer);state.busy=false;await c.refresh();assert.equal(calls.length,1);}finally{c.dispose();}
});
test('same-graph invalidation does not remove the current stylesheet before async work',async()=>{
 const{c,calls}=fixture();try{await c.refresh();c.invalidate();assert.equal(calls.length,1);await c.refresh();assert.equal(calls.length,1);}finally{c.dispose();}
});
test('temporary query failure preserves visible CSS, reports staleness and can recover',async t=>{
 t.mock.method(console,'error',()=>{});const{c,state,calls,status}=fixture();try{await c.refresh();state.readError=true;await c.refresh();assert.equal(calls.length,1);assert.match(status.at(-1),/keeping previous decorations/);state.readError=false;await c.refresh();assert.equal(calls.length,1);assert.match(status.at(-1),/Decorating/);}finally{c.dispose();}
});
test('successful empty results remove decorations rather than keeping deleted tags forever',async()=>{
 const{c,state,calls}=fixture();try{await c.refresh();state.raw=[];await c.refresh();assert.equal(calls.length,2);assert.ok(!calls.at(-1).includes('border-radius'));}finally{c.dispose();}
});
test('disable removes CSS immediately, even while authoring is busy',async()=>{
 const{c,state,calls}=fixture();try{await c.refresh();state.busy=true;state.enabled=false;c.invalidate();assert.match(calls.at(-1),/disabled/);}finally{c.dispose();}
});
test('graph reset removes previous CSS before a slow or failing new graph read',async t=>{
 t.mock.method(console,'error',()=>{});const{c,state,calls}=fixture();try{await c.refresh();state.graph='b';state.readError=true;c.reset();assert.match(calls.at(-1),/disabled/);await c.refresh();assert.equal(c.cssGraph,null);assert.match(calls.at(-1),/disabled/);}finally{c.dispose();}
});
test('missed graph event is caught by the next refresh before stale CSS is reused',async t=>{
 t.mock.method(console,'error',()=>{});const{c,state,calls}=fixture();try{await c.refresh();state.graph='b';state.readError=true;await c.refresh();assert.match(calls.at(-1),/disabled/);}finally{c.dispose();}
});
test('in-flight snapshot is not committed when an authoring mutation starts',async()=>{
 const{c,state,calls,gateway}=fixture();try{await c.refresh();gateway.taggedNodes=async()=>{state.busy=true;return[];};await c.refresh();assert.equal(calls.length,1);assert.ok(c.timer);}finally{c.dispose();}
});
test('late graph A refresh cannot restore its stylesheet after reset',async()=>{
 const{c,state,calls,gateway}=fixture();let release;try{await c.refresh();gateway.taggedNodes=()=>new Promise(r=>{release=r;});const pending=c.refresh();await new Promise(r=>setImmediate(r));state.graph='b';c.reset();release(state.raw);await pending;assert.match(calls.at(-1),/disabled/);assert.equal(c.cssGraph,null);}finally{c.dispose();}
});
test('same nodes in different database order compile to exactly the same CSS',()=>{
 const a={uuid,tagKeys:['slide'],values:{}},b={uuid:other,tagKeys:['publication'],values:{}};
 assert.equal(compileCss([a,b],schema,styles),compileCss([b,a],schema,styles));
});
test('ordinary text edits and query-order changes cause no new stylesheet injection',async()=>{
 const{c,state,calls}=fixture();try{state.raw.push({uuid:other,'block/tags':[10]});await c.refresh();for(let i=0;i<8;i++){state.raw.reverse();state.raw[0]['block/title']='typed '+i;await c.refresh();}assert.equal(calls.length,1);}finally{c.dispose();}
});
test('initial styles start immediately but a busy authoring lock retries at the normal throttle',t=>{
 t.mock.timers.enable({apis:['setTimeout']});const {c,state}=fixture();let checks=0;state.busy=true;c.isBusy=()=>{checks++;return state.busy;};
 try{c.schedule();t.mock.timers.tick(0);assert.equal(checks,1);t.mock.timers.tick(10);assert.equal(checks,1);t.mock.timers.tick(640);assert.equal(checks,2);}finally{c.dispose();}
});
