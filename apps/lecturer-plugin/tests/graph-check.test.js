// A graph check is repeated only after a call into Logseq (change speed-up-the-plugin, todo.md P1).
import test from 'node:test';
import assert from 'node:assert/strict';
import {countHostCalls} from '../src/graph-check.js';
import {LogseqGateway,GraphSession} from '../src/api.js';

test('the counting wrapper keeps getters, private fields and the calls of the SDK',async()=>{
  class Sdk{#calls=0;get Editor(){const self=this;return {getBlock:async id=>{self.#calls++;return id;}};}get calls(){return this.#calls;}settings={theme:'light'};}
  const sdk=new Sdk();let counted=0;const wrapped=countHostCalls(sdk,()=>counted++);
  assert.equal(await wrapped.Editor.getBlock(7),7);await wrapped.Editor.getBlock(8);
  assert.equal(counted,2);assert.equal(sdk.calls,2);assert.equal(wrapped.calls,2);assert.equal(wrapped.settings.theme,'light');
});

test('a second graph check without a call in between does not ask Logseq again',async()=>{
  let graph='a',asked=0;
  const gateway=new LogseqGateway({App:{getCurrentGraph:async()=>{asked++;return {url:graph};}},Editor:{createTag:async()=>({})}});
  const session=new GraphSession(gateway,'a',0,()=>0);
  await session.check();await session.check();assert.equal(asked,1);
  await session.write(()=>gateway.createTag('x','u'));assert.equal(asked,2,'the check after the write asks again');
  await session.check();assert.equal(asked,2);
  graph='b';await gateway.createTag('y','v');
  await assert.rejects(session.check(),/Graph changed/);assert.equal(asked,3);
});
