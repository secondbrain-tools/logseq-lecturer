import test from 'node:test';
import assert from 'node:assert/strict';
import {applyLiveCodingPreset,liveCodingPair,browserFieldAllowed} from '../src/browser-fields.js';

test('interrupted Live Coding creation resumes without duplicates or replacing edits', async()=>{
  const pair=liveCodingPair('examples/demo','8080');
  const rows=[];
  let fail=true;
  const ports={
    read:async()=>structuredClone(rows),
    create:async title=>rows.push({uuid:rows.length+1,title,values:{}}),
    tag:async uuid=>{rows[uuid-1].kind='browser-pane';},
    save:async({uuid},key,value)=>{if(!fail||key!=='port')rows[uuid-1].values[key]=value;}
  };
  await assert.rejects(applyLiveCodingPreset(pair,ports),/verify port/);
  fail=false;
  await applyLiveCodingPreset(pair,ports);
  await applyLiveCodingPreset(pair,ports);
  assert.deepEqual(rows.map(({title,values})=>({title,values})),pair);
  rows[0].values.project_directory='my edit';
  await assert.rejects(applyLiveCodingPreset(pair,ports),/differs/);
  assert.equal(rows[0].values.project_directory,'my edit');
  assert.throws(()=>liveCodingPair('../outside','3000'));
});
test('source choice limits controls and nested leaves have no independent display',()=>{
  assert.equal(browserFieldAllowed('browser_url',{browser_source:'code-server'}),false);
  assert.equal(browserFieldAllowed('browser_display',{$insideBrowser:true}),false);
  assert.equal(browserFieldAllowed('browser_url',{}),true);
});

test('named preview uses a runtime ID without a port or executable',()=>{
  assert.deepEqual(liveCodingPair('demo','vite','service')[1].values,{browser_source:'service',browser_service:'vite'});
  assert.throws(()=>liveCodingPair('.','./start.sh','service'),/runtime ID/);
  assert.equal(browserFieldAllowed('browser_service',{}),false);
  assert.equal(browserFieldAllowed('browser_service',{browser_source:'service'}),true);
  assert.equal(browserFieldAllowed('port',{browser_source:'service'}),false);
});

test('Workspace project and runtime directory have separate settings', () => {
  const values={browser_source:'code-server',project_source:'project'};
  assert.equal(browserFieldAllowed('project_key',values),true);
  assert.equal(browserFieldAllowed('project_directory',values),false);
  assert.equal(browserFieldAllowed('project_key',{...values,browser_source:'website'}),false);
  assert.equal(browserFieldAllowed('project_key',{browser_source:'code-server'}),false);
  for(const action of ['continue','add','replace',null])
    assert.equal(browserFieldAllowed('project_step',{...values,project_action:action}),['add','replace'].includes(action));
});
