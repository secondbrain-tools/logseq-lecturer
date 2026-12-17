import test from 'node:test';
import assert from 'node:assert/strict';
import { OperationReport } from '../src/report.js';
const storage=()=>{const data=new Map();return {getItem:key=>data.get(key),setItem:(key,v)=>data.set(key,v)};};
test('failure appends to creation history rather than replacing it',()=>{
  let screen='';const journal=new OperationReport({render:text=>{screen=text;}});
  journal.begin('Install');journal.append('Create #ll.Slide');journal.append('Create property: Outputs');journal.error('Query: ...\nExtra inputs passed');
  assert.ok(screen.includes('Create #ll.Slide'));assert.ok(screen.includes('Create property: Outputs'));assert.ok(screen.includes('Extra inputs passed'));
});
test('history survives panel reopen/new reporter when storage is available',()=>{
  const local=storage(), a=new OperationReport({storage:local});a.append('failed operation');
  const b=new OperationReport({storage:local});b.append('Ready.');
  assert.ok(b.snapshot().includes('failed operation'));assert.ok(b.snapshot().includes('Ready.'));
});
test('starting a new operation does not erase the previous failed operation',()=>{
  const j=new OperationReport();j.error('FIRST');j.begin('Retry');assert.ok(j.snapshot().includes('FIRST'));
});
test('denied local storage does not break the report or the installer',()=>{
  const j=new OperationReport({storage:{getItem(){throw new Error('denied');}}});
  assert.equal(j.storageAvailable,false);assert.doesNotThrow(()=>j.append('still readable'));
});
test('storage quota exhaustion retains current-session history',()=>{
  const j=new OperationReport({storage:{getItem(){return '';},setItem(){throw new Error('quota');}}});
  j.append('retained');assert.equal(j.storageAvailable,false);assert.ok(j.snapshot().includes('retained'));
});
test('bounded history marks truncation and retains the newest error',()=>{
  const j=new OperationReport({maxChars:100});j.append('x'.repeat(200));j.error('LATEST ERROR');
  assert.match(j.snapshot(),/Older history truncated/);assert.match(j.snapshot(),/LATEST ERROR/);
});
test('only explicit clear removes history',()=>{
  const local=storage();const j=new OperationReport({storage:local});j.append('old');j.clear();
  assert.equal(j.snapshot(),'');assert.equal(new OperationReport({storage:local}).snapshot(),'');
});

test('coalesce renders at most once per interval and always delivers the last call', async () => {
  const { coalesce } = await import('../src/report.js');
  let clock = 0, calls = 0; const timers = [];
  const render = coalesce(() => { calls++; }, { interval:100, now:() => clock, setTimer:(fn, ms) => timers.push({ fn, at:clock + ms }) });
  render();
  assert.equal(calls, 1, 'the first call renders immediately');
  for (let i = 0; i < 500; i++) { clock += 1; render(); }
  assert.equal(calls, 1, 'appends within the interval are coalesced');
  assert.equal(timers.length, 1, 'only one trailing render is scheduled');
  clock = timers[0].at; timers.shift().fn();
  assert.equal(calls, 2, 'the trailing render delivers the latest state');
  clock += 1000; render();
  assert.equal(calls, 3);
});

test('routine start-up messages are shown but not persisted',()=>{
  const local=storage();const a=new OperationReport({storage:local});
  a.append('Install complete');a.routine('Ready. Lecturer 1.0. Loading the extension has not changed the graph.');
  assert.match(a.snapshot(),/Ready\. Lecturer/);
  const b=new OperationReport({storage:local});
  assert.match(b.snapshot(),/Install complete/);assert.doesNotMatch(b.snapshot(),/Ready\. Lecturer/);
});
test('summary line skips timestamps, section markers and routine messages',async()=>{
  const {summaryLine}=await import('../src/report.js');
  const text=['[t1] ----- Check uninstall blockers (read-only) -----','[t2] No external uses found. 37 schema entities are eligible for removal.','[t3] Start-value tracking ready: 0 existing Lecturer node(s) recorded read-only.'].join('\n');
  assert.equal(summaryLine(text),'No external uses found. 37 schema entities are eligible for removal.');
  assert.equal(summaryLine('[t] ERROR\n[t] Query failed'),'Query failed');
  assert.equal(summaryLine(''),'');
});
