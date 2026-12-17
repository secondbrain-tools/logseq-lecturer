/** Fault-injected save lifecycle tests; complementary to tests/e2e native-host coverage. */
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const parts=await Promise.all(['src/sha1.js','src/conditions.js','src/model.js','tests/mock-gateway.js','tests/browser-fixture.js'].map(async name=>(await fs.readFile(path.join(root,name),'utf8')).replace(/^import .*?;\n/gm,'').replace(/^export /gm,'')));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox']});
const page=await browser.newPage();page.setDefaultTimeout(90000);

const errors=[];page.on('pageerror',e=>errors.push(String(e)));
try{
  await page.setContent('<!doctype html><html><head></head><body></body></html>');
  await page.evaluate(()=>{if(!crypto.randomUUID)crypto.randomUUID=()=>{const a=crypto.getRandomValues(new Uint8Array(16));a[6]=(a[6]&15)|64;a[8]=(a[8]&63)|128;const s=[...a].map(x=>x.toString(16).padStart(2,'0')).join('');return s.slice(0,8)+'-'+s.slice(8,12)+'-'+s.slice(12,16)+'-'+s.slice(16,20)+'-'+s.slice(20);};window.__fixtureOptions={settings:{outlineMode:'edit',nativeAuthoring:false,enableStyles:false}};});
  await page.addScriptTag({content:'(()=>{'+parts.join('\n')+'})();'});
  await page.evaluate(()=>{
    const original=logseq.provideStyle;
    logseq.provideStyle=s=>{original(s);let style=document.getElementById('fixture-'+s.key);if(!style){style=document.createElement('style');style.id='fixture-'+s.key;document.head.append(style);}style.textContent=s.style;};
  });
  await page.addScriptTag({content:(await fs.readFile(path.join(root,'dist/index.js'),'utf8')).replace('outline.start();','globalThis.__probeOutline=outline;outline.start();')});
  await page.waitForFunction(()=>document.getElementById('report').textContent.includes('Ready.'));
  await page.locator('#setup-status button[data-action=review]:visible').click();await page.locator('#confirm-install').click();
  await page.waitForFunction(()=>document.getElementById('report').textContent.includes('Installation complete.'));


  await page.evaluate(()=>{
    document.getElementById('app').hidden=true;const g=__fixture.memory,all=[...g.entities.values()],tag=key=>all.find(e=>e.kind==='tag'&&e['block/title']==='ll.'+key),prop=key=>all.find(e=>e.apiKey==='logseq_lecturer_'+key);
    const pub=g.insert({'block/title':'Save test publication','block/tags':[tag('Lecture')['db/id']]});
    window.__slide=g.insert({'block/title':'Save test slide','block/tags':[tag('Slide')['db/id']],'block/parent':pub['db/id'],'block/order':'a'});window.__layoutProp=prop('layout_common');
    const host=document.createElement('section');host.id='save-host';host.className='ls-block';host.setAttribute('blockid',__slide['block/uuid']);host.innerHTML='<div class="block-content-wrapper">Save test slide</div><div class="ls-properties-area"></div>';document.body.append(host);
  });
  // A Slide without output-specific values shows one linked Layout gallery that writes the shared field.
  await page.click('#save-host [data-ll-tab=slide]');
  const field='#save-host [data-ll-field=layout_common] select';await page.waitForSelector('#save-host [data-ll-field=layout_common] [role=radiogroup]');
  const pick=value=>page.locator(`#save-host [data-ll-field=layout_common] [data-ll-option="${value}"]`).click();
  const option='#save-host [data-ll-field=layout_common] [data-ll-option=flow]';
  await page.evaluate(()=>{
    const query=logseq.DB.datascriptQuery;window.__holdOrder=false;
    logseq.DB.datascriptQuery=async(...args)=>__holdOrder&&args[0].includes(':block/tags ?tag')?new Promise(()=>{}):query(...args);
    window.__originalWrite=logseq.Editor.upsertBlockProperty;
    logseq.Editor.upsertBlockProperty=async(...args)=>{const result=await __originalWrite(...args);__holdOrder=true;return result;};
  });
  for(const value of ['flow','columns']){
    await pick(value);
    await page.waitForFunction(sel=>!document.querySelector(sel)?.disabled,option,{timeout:2000});
    assert.equal(await page.locator(field).inputValue(),value);
  }
  console.log('PASS: changing Layout/Flow and editing again unlocks without waiting for unrelated slide-order reads');
  await page.evaluate(()=>{
    window.__writeCount=0;window.__ackPending=false;
    logseq.Editor.upsertBlockProperty=async(...args)=>{__writeCount++;const result=await __originalWrite(...args);__ackPending=true;await new Promise(r=>{window.__releaseAck=r;});return result;};
  });
  // Split-x stays shared; Rows would be written for the presentation only and split the setting.
  await pick('split-x');await page.waitForFunction(()=>__ackPending);
  assert.equal(await page.locator(option).isDisabled(),true);
  await page.waitForFunction(()=>document.querySelector('#save-host .ll-status')?.textContent.includes('Still waiting: Writing property'),undefined,{timeout:11000});
  assert.equal(await page.evaluate(()=>__writeCount),1);assert.equal(await page.evaluate(()=>__probeOutline.installer.busy),true);
  await page.evaluate(()=>__releaseAck());
  await page.waitForFunction(sel=>!document.querySelector(sel)?.disabled,option,{timeout:2000});
  assert.equal(await page.locator(field).inputValue(),'split-x');
  console.log('PASS: delayed host acknowledgement is reported, keeps the write lock, never retries, and unlocks when acknowledged');
  await page.evaluate(()=>{logseq.Editor.upsertBlockProperty=async()=>{throw new Error('Simulated host rejection');};});
  await pick('flow');
  await page.waitForFunction(sel=>!document.querySelector(sel)?.disabled,option,{timeout:2000});
  assert.ok((await page.locator('#save-host .ll-status').textContent()).includes('Simulated host rejection'));
  assert.equal(await page.locator(field).inputValue(),'split-x');
  console.log('PASS: rejected writes restore the confirmed selection and unlock the editor');
  assert.deepEqual(errors,[]);
}finally{await browser.close();}
