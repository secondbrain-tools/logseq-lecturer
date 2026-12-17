import test from 'node:test';
import assert from 'node:assert/strict';
import {createFirstSlideResolver} from '../src/structure-context.js';
import {OutlineWorkQueue,outlineReadSnapshot} from '../src/outline-snapshot.js';
const uuid=i=>`11111111-1111-4111-8111-${String(i).padStart(12,'0')}`;
function fixture(count=60){
  const inv={tags:new Map([['slide',{id:10}],['publication',{id:11}]])};
  const pub={id:1,uuid:uuid(1),'block/tags':[11]},slides=Array.from({length:count},(_,i)=>({id:i+20,uuid:uuid(i+20),'block/tags':[10],'block/parent':1,'block/order':String(i).padStart(4,'0')}));
  const calls={slides:0,pull:0};
  const gateway={taggedNodes:async()=>{calls.slides++;return slides;},pull:async id=>{calls.pull++;return id===1?pub:null;}};
  return {inv,pub,slides,calls,gateway};
}
test('all visible slides share one order calculation and one ancestor lookup',async()=>{
  const {inv,slides,calls,gateway}=fixture();const resolve=createFirstSlideResolver(inv,gateway);
  const results=await Promise.all(slides.map(resolve));assert.equal(results[0].firstSlide,true);assert.ok(results.slice(1).every(r=>r.firstSlide===false));
  assert.deepEqual(calls,{slides:1,pull:1});
});
test('a new data revision recomputes reordered slides',async()=>{
  const {inv,slides,gateway}=fixture(2);const resolve=createFirstSlideResolver(inv,gateway);
  assert.equal((await resolve(slides[0])).firstSlide,true);slides[0]['block/order']='z';
  assert.equal((await createFirstSlideResolver(inv,gateway)(slides[1])).firstSlide,true);
});
test('ambiguous order and cyclic ancestry keep first-slide status unknown',async()=>{
  const {inv,slides,gateway}=fixture(2);slides[1]['block/order']=slides[0]['block/order'];
  assert.equal((await createFirstSlideResolver(inv,gateway)(slides[0])).firstSlide,null);
  slides[0]['block/parent']=slides[1].id;slides[1]['block/parent']=slides[0].id;
  assert.equal((await createFirstSlideResolver(inv,gateway)(slides[0])).firstSlide,null);
});
test('invalid order in another publication does not hide a valid first slide',async()=>{
  const {inv,slides,gateway}=fixture(3),pub2={id:2,uuid:uuid(2),'block/tags':[11]};
  slides[1]['block/parent']=2;slides[2]['block/parent']=2;slides[1]['block/order']='a';slides[2]['block/order']='a';
  gateway.pull=async id=>id===2?pub2:{id:1,'block/tags':[11]};const resolve=createFirstSlideResolver(inv,gateway);
  assert.equal((await resolve(slides[0])).firstSlide,true);assert.equal((await resolve(slides[1])).firstSlide,null);
});
test('a failed shared read is evicted so transient host errors can recover',async()=>{
  let calls=0;const gateway=outlineReadSnapshot({pull:async()=>{if(++calls===1)throw new Error('temporary');return {id:4};}});
  await assert.rejects(gateway.pull(4),/temporary/);assert.deepEqual(await gateway.pull(4),{id:4});assert.equal(calls,2);
});
test('queued slide work is bounded and cannot starve ordinary blocks',async()=>{
  const queue=new OutlineWorkQueue(),releases=[];let slides=0,max=0;
  const pending=Array.from({length:5},()=>queue.run(async()=>{slides++;max=Math.max(max,slides);await new Promise(r=>releases.push(r));slides--;},true));
  await new Promise(r=>setImmediate(r));assert.equal(slides,2);assert.equal(await queue.run(async()=>42),42);
  while(releases.length||slides){for(const release of releases.splice(0))release();await new Promise(r=>setImmediate(r));}
  await Promise.all(pending);assert.equal(max,2);
});
