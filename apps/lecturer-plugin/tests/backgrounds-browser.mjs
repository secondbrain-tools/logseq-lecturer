/** Current compiled extension in the native SDK fixture; no live graph writes. */
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const parts=await Promise.all(['src/sha1.js','src/conditions.js','src/model.js','tests/mock-gateway.js','tests/browser-fixture.js'].map(async name=>(await fs.readFile(path.join(root,name),'utf8')).replace(/^import .*?;\n/gm,'').replace(/^export /gm,'')));
const bundle=await fs.readFile(path.join(root,'dist/index.js'),'utf8');
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1180,height:850}});page.setDefaultTimeout(20000);
const errors=[];page.on('pageerror',e=>errors.push(String(e)));
try{
 await page.setContent('<!doctype html><html data-theme="light"><head></head><body></body></html>');
 await page.evaluate(()=>{
  if(!crypto.randomUUID)crypto.randomUUID=()=>{const a=crypto.getRandomValues(new Uint8Array(16));a[6]=(a[6]&15)|64;a[8]=(a[8]&63)|128;const s=[...a].map(x=>x.toString(16).padStart(2,'0')).join('');return s.slice(0,8)+'-'+s.slice(8,12)+'-'+s.slice(12,16)+'-'+s.slice(16,20)+'-'+s.slice(20);};
  window.__fixtureOptions={settings:{outlineMode:'edit'}};});
 await page.addScriptTag({content:'(()=>{'+parts.join('\n')+'})();'});
 await page.addScriptTag({content:bundle});
 await page.waitForFunction(()=>document.getElementById('report').textContent.includes('Ready.'));
 await page.locator('#setup-status button[data-action=review]:visible').click();await page.locator('#confirm-install').click();
 await page.waitForFunction(()=>document.getElementById('report').textContent.includes('Installation complete.'));
 await page.evaluate(()=>{
  const m=__fixture.memory,tag=name=>[...m.entities.values()].find(e=>e.kind==='tag'&&e['block/title']==='ll.'+name);
  const nodes=[m.insert({'block/title':'![Title image](../assets/title.png)','block/tags':[tag('Slide.Background')['db/id']]}),m.insert({'block/title':'![Block video](../assets/video.webm)','block/tags':[tag('Block.Background')['db/id']]})];
  window.__backgroundNodes=nodes;document.getElementById('app').style.display='none';
  const area=document.createElement('main');area.id='background-fixture';area.style.cssText='max-width:1060px;margin:24px auto;padding:16px;font-family:system-ui';
  const title=document.createElement('h1');title.textContent='Lecturer backgrounds';area.append(title);document.body.append(area);
  nodes.forEach((n,i)=>{const host=document.createElement('div');host.className='ls-block';host.id='bg-'+i;host.setAttribute('blockid',n['block/uuid']);host.style.cssText='margin:24px 0;padding:16px;border:1px solid #cdd7db;border-radius:6px';const t=document.createElement('strong');t.textContent=i?'Attached video · parent block background':'Attached image · slide background';host.append(t);area.append(host);});
 });
 for(const id of ['#bg-0','#bg-1'])await page.waitForSelector(id+' [data-ll-field=background_fit] select');
 assert.equal(await page.locator('#bg-0 [data-ll-field=background_video_loop]').count(),0);
 assert.equal(await page.locator('#bg-1 [data-ll-field=background_video_loop]').count(),1);
 assert.equal(await page.locator('#bg-0 [data-ll-field=slide_type]').count(),0);
 await page.locator('#bg-0 [data-ll-field=background_fit] select').selectOption('contain');
 await page.locator('#bg-0 [data-ll-field=background_position] select').selectOption('top-right');
 await page.locator('#bg-1 [data-ll-field=background_video_loop] select').selectOption('false');
 await page.waitForFunction(()=>{
  const prop=[...__fixture.memory.entities.values()].find(e=>e.apiKey==='logseq_lecturer_background_video_loop');
  return __backgroundNodes[1][prop['db/ident']]===false;
 });
 const state=await page.evaluate(()=>{
  const m=__fixture.memory,p=key=>[...m.entities.values()].find(e=>e.apiKey==='logseq_lecturer_'+key),choice=key=>m.entities.get(__backgroundNodes[0][p(key)['db/ident']])?.['block/title'];
  return {fit:choice('background_fit'),position:choice('background_position'),text:__backgroundNodes[0]['block/title']};
 });
 assert.equal(state.fit,'Contain');assert.equal(state.position,'Top-right');assert.equal(state.text,'![Title image](../assets/title.png)');
 const output=path.join(root,'output/playwright');await fs.mkdir(output,{recursive:true});
 await page.screenshot({path:path.join(output,'background-controls.png'),fullPage:true});
 await page.setViewportSize({width:560,height:900});
 await page.screenshot({path:path.join(output,'background-controls-narrow.png'),fullPage:true});
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 assert.deepEqual(errors,[]);
 console.log('PASS: compiled editor installs both background types, exposes media controls, saves native choices/false, and fits a narrow viewport.');
}finally{await browser.close();}
