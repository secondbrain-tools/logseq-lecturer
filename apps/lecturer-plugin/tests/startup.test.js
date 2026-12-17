import test from 'node:test';
import assert from 'node:assert/strict';
import { launch } from '../src/startup.js';
import { withTimeout } from '../src/async.js';
import { LogseqGateway } from '../src/api.js';

function fixture() {
  const events=[], commands=new Map(); let callback;
  const mark=name=>(...args)=>{events.push(name);return undefined;};
  const sdk={
    // Deliberately do NOT await callback: this matches the real SDK contract.
    ready:fn=>{callback=fn;fn();return Promise.resolve();},
    useSettingsSchema:mark('settings'),setMainUIInlineStyle:mark('panel-style'),
    provideModel:mark('model'),showMainUI:mark('show'),beforeunload:mark('unload'),
    App:{registerUIItem:mark('toolbar'),registerCommandPalette:(opts,fn)=>{events.push(opts.key);commands.set(opts.key,fn);},registerPageMenuItem:mark('page-menu')},
    Editor:{registerBlockContextMenuItem:mark('block-menu'),registerSlashCommand:mark('slash')}
  };
  return {sdk,events,commands,get callback(){return callback;}};
}
test('settings and commands exist before asynchronous initialization',async()=>{
  const f=fixture();let finish;
  const blocked=new Promise(r=>{finish=r;});
  const boot=launch(f.sdk,()=>blocked);
  assert.ok(f.events.includes('settings'));assert.ok(f.events.includes('toolbar'));
  assert.ok(f.commands.has('lecturer-open'));assert.ok(f.commands.has('lecturer-diagnostics'));
  f.commands.get('lecturer-open')();assert.ok(f.events.includes('show'));
  finish({open:()=>{}});await boot.settled;boot.dispose();
});
test('async initializer rejection is caught even when SDK ignores its Promise',async()=>{
  const f=fixture(), reports=[];
  const original=console.error; console.error=()=>{};
  try {
    const boot=launch(f.sdk,async()=>{throw new Error('schema failed');},{report:m=>reports.push(m)});
    assert.equal(await boot.settled,null);
    assert.ok(reports.some(m=>m.includes('schema failed')));
    assert.ok(f.commands.has('lecturer-open'));assert.ok(f.events.includes('show'));
    boot.dispose();
  } finally {console.error=original;}
});
test('optional toolbar failure does not prevent commands or authoring startup',async()=>{
  const f=fixture();f.sdk.App.registerUIItem=()=>{throw new Error('no toolbar');};
  const old=console.error;console.error=()=>{};
  try {
    const actions={open:()=>{}};const boot=launch(f.sdk,async()=>actions);
    assert.equal(await boot.settled,actions);assert.ok(f.commands.has('lecturer-open'));boot.dispose();
  }finally{console.error=old;}
});
test('ready callback is guarded against duplicate execution',async()=>{
  const f=fixture();let initialized=0;
  const boot=launch(f.sdk,async()=>{initialized++;return {open:()=>{}};});
  f.callback();await boot.settled;assert.equal(initialized,1);assert.equal(f.events.filter(e=>e==='toolbar').length,1);boot.dispose();
});
test('disposal before initialization completes disposes late resources',async()=>{
  const f=fixture();let finish,cleaned=0;const pending=new Promise(r=>finish=r);
  const boot=launch(f.sdk,()=>pending);boot.dispose();finish({dispose:()=>cleaned++});
  await new Promise(r=>setImmediate(r));assert.equal(cleaned,1);
});
test('read timeout is bounded and does not retry the underlying request',async()=>{
  let requests=0;
  await assert.rejects(withTimeout(()=>{requests++;return new Promise(()=>{});},10,'Slow read'),/Slow read did not respond/);
  assert.equal(requests,1);
});
test('fast read resolves and thrown read errors are preserved',async()=>{
  assert.equal(await withTimeout(()=>42,100,'fast'),42);
  await assert.rejects(withTimeout(()=>{throw new Error('missing API');},100),/missing API/);
});
test('DB availability check does not fetch every tag',async()=>{
  let allTags=0;
  const g=new LogseqGateway({App:{checkCurrentIsDbGraph:async()=>true,getCurrentGraph:async()=>({url:'db://test'})},Editor:{getAllTags:async()=>{allTags++;return[];}}});
  assert.equal(await g.requireDb(),'db://test');assert.equal(allTags,0);
});
test('hung graph API returns a clear read timeout',async()=>{
  const g=new LogseqGateway({App:{getCurrentGraph:()=>new Promise(()=>{})}},{readTimeoutMs:10});
  await assert.rejects(g.graphToken(),/App.getCurrentGraph did not respond/);
});
