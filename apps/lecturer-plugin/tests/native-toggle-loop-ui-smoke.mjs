/** Actual compiled plugin in Chromium: a Lecturer block whose native "Show hidden properties"
 * chip is also a property pill must not start an endless loop between the plugin's
 * MutationObserver and hideDuplicates (todo.md P2). Run after npm run build. */
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const parts=await Promise.all(['src/sha1.js','src/conditions.js','src/model.js','tests/mock-gateway.js','tests/browser-fixture.js'].map(async name=>(await fs.readFile(path.join(root,name),'utf8')).replace(/^import .*?;\n/gm,'').replace(/^export /gm,'')));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox']});
const page=await browser.newPage();page.setDefaultTimeout(30000);
const step=text=>console.log('step: '+text);
const errors=[];page.on('pageerror',e=>errors.push(String(e)));
// A frozen page never answers; Playwright's evaluate has no timeout of its own.
const within=(ms,promise,what)=>Promise.race([promise,new Promise((_,reject)=>setTimeout(()=>reject(new Error(`${what}: no answer within ${ms} ms, the page is frozen`)),ms))]);
try{
  await page.setContent('<!doctype html><html><head></head><body></body></html>');
  await page.evaluate(()=>{if(!crypto.randomUUID)crypto.randomUUID=()=>{const a=crypto.getRandomValues(new Uint8Array(16));a[6]=(a[6]&15)|64;a[8]=(a[8]&63)|128;const s=[...a].map(x=>x.toString(16).padStart(2,'0')).join('');return s.slice(0,8)+'-'+s.slice(8,12)+'-'+s.slice(12,16)+'-'+s.slice(16,20)+'-'+s.slice(20);};window.__fixtureOptions={settings:{outlineMode:'minimal',nativeAuthoring:false,enableStyles:false}};});
  await page.addScriptTag({content:'(()=>{'+parts.join('\n')+'})();'});
  await page.addScriptTag({content:await fs.readFile(path.join(root,'dist/index.js'),'utf8')});
  await page.waitForFunction(()=>document.getElementById('report').textContent.includes('Ready.'));
  await page.locator('#setup-status button[data-action=review]:visible').click();await page.locator('#confirm-install').click();
  await page.waitForFunction(()=>document.getElementById('report').textContent.includes('Installation complete.'));
  step('schema installed');
  await page.evaluate(()=>{
    const memory=__fixture.memory,tag=[...memory.entities.values()].find(e=>e.kind==='tag'&&e['block/title']==='ll.Slide');
    const node=memory.insert({'block/title':'Columns','block/tags':[tag['db/id']]});
    document.getElementById('app').hidden=true;
    window.__mutations=0;
    // The block a view starts with: Logseq shows the chip "Show hidden properties" as a pill.
    const host=document.createElement('section');host.className='ls-block';host.setAttribute('blockid',node['block/uuid']);
    host.innerHTML='<div class="block-content-wrapper">Columns</div><div class="ls-properties-area"><div class="bottom-property-pill bottom-property-hidden-toggle-btn" role="button">Show hidden properties</div></div>';
    new MutationObserver(records=>{window.__mutations+=records.length;}).observe(host,{attributes:true,subtree:true});
    document.body.append(host);
  });
  step('host mounted');
  await within(35000,page.waitForFunction(()=>document.querySelector('.ls-block .ll-outline-controls')),'controls');
  step('controls mounted');
  // A timer answers only when the microtask queue empties; the loop never lets it.
  assert.equal(await within(5000,page.evaluate(()=>new Promise(r=>setTimeout(()=>r('responsive'),200))),'timer after mount'),'responsive');
  const settled=await within(5000,page.evaluate(async()=>{const before=__mutations;await new Promise(r=>setTimeout(r,500));return __mutations-before;}),'mutation count');
  assert.equal(settled,0,`attributes kept changing after the controls were mounted: ${settled} records in 500 ms`);
  console.log('PASS: a block with the native hidden-properties chip keeps the page responsive');
  assert.deepEqual(errors,[]);
}finally{await within(5000,browser.close(),'close').catch(()=>process.exit(process.exitCode||1));}
