/** Media tabs start their groups at the top (openspec authoring-ribbons, "Start the groups of a media tab at the top";
 * change clarify-layouts-tools-and-keys). The compiled plugin and the SDK fixture in Chromium. */
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
const root=path.resolve(import.meta.dirname,'..');
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const parts=await Promise.all(['src/sha1.js','src/conditions.js','src/model.js','tests/mock-gateway.js','tests/browser-fixture.js'].map(async name=>(await fs.readFile(path.join(root,name),'utf8')).replace(/^import .*?;\n/gm,'').replace(/^export /gm,'')));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1200,height:1000}});page.setDefaultTimeout(30000);
const errors=[];page.on('pageerror',e=>errors.push(String(e)));
const output=path.join(root,'output/playwright/media-tab');await fs.mkdir(output,{recursive:true});
try{
 await page.setContent('<!doctype html><html><head></head><body></body></html>');
 await page.evaluate(()=>{if(!crypto.randomUUID)crypto.randomUUID=()=>{const a=crypto.getRandomValues(new Uint8Array(16));a[6]=(a[6]&15)|64;a[8]=(a[8]&63)|128;const s=[...a].map(x=>x.toString(16).padStart(2,'0')).join('');return s.slice(0,8)+'-'+s.slice(8,12)+'-'+s.slice(12,16)+'-'+s.slice(16,20)+'-'+s.slice(20);};window.__fixtureOptions={settings:{outlineMode:'edit',nativeAuthoring:false,enableStyles:false}};});
 await page.addScriptTag({content:'(()=>{'+parts.join('\n')+'})();'});
 await page.evaluate(()=>{const original=logseq.provideStyle;logseq.provideStyle=s=>{original(s);let style=document.getElementById('fixture-'+s.key);if(!style){style=document.createElement('style');style.id='fixture-'+s.key;document.head.append(style);}style.textContent=s.style;};});
 await page.addScriptTag({content:(await fs.readFile(path.join(root,'dist/index.js'),'utf8')).replace('outline.start();','globalThis.__probeOutline=outline;outline.start();')});
 await page.waitForFunction(()=>document.getElementById('report').textContent.includes('Ready.'));
 await page.locator('#setup-status button[data-action=review]:visible').click();await page.locator('#confirm-install').click();await page.waitForFunction(()=>document.getElementById('report').textContent.includes('Installation complete.'));
 await page.evaluate(()=>{
  document.getElementById('app').hidden=true;document.body.style.cssText='font:13px system-ui;margin:20px;color:#24313b;background:#fff';
  const g=__fixture.memory,all=()=>[...g.entities.values()],tag=k=>all().find(e=>e.kind==='tag'&&e['block/title']==='ll.'+k),prop=k=>all().find(e=>e.apiKey==='logseq_lecturer_'+k);
  const choice=(k,label)=>all().find(e=>e.kind==='choice'&&e['block/parent']===prop(k)['db/id']&&e['block/title']===label)['db/id'];
  window.__ribbonScenes={};window.__ribbonProps={prop,choice};
  for(const [id,type,title]of [['image','Block','![Image](image.png)'],['video','Block','![Video](movie.webm)'],['diagram','Block','{{renderer :drawio, diagram.svg}}']]){
   const node=g.insert({'block/title':title,'block/tags':[tag(type)['db/id']]});__ribbonScenes[id]=node;
   const host=document.createElement('section');host.id='scene-'+id;host.className='ls-block';host.setAttribute('blockid',node['block/uuid']);host.style.cssText='margin:20px 0;padding:10px;border:1px solid #ccd4da;max-width:100%;box-sizing:border-box';host.innerHTML='<div class="block-content-wrapper">'+title+'</div><div class="ls-properties-area"><span>Native properties</span></div>';document.body.append(host);
  }
 });
 for(const tab of ['image','video','diagram']){
  const scene=page.locator('#scene-'+tab);
  await scene.locator('[data-ll-tab='+tab+']').click();
  await scene.locator('.ll-task-group').first().waitFor();
  const tops=await scene.evaluate(el=>Object.fromEntries([...el.querySelectorAll('.ll-task-group')].filter(g=>g.offsetParent).map(g=>{
   const box=g.getBoundingClientRect();return [g.querySelector('legend')?.textContent.trim()??g.dataset.llGroup,{top:Math.round(box.top),bottom:Math.round(box.bottom)}];})));
  assert.ok(tops.Size&&tops.Align,tab+' '+JSON.stringify(tops));
  // Size and the column beside it start at one top edge; Effects may wrap below Align in a narrow column.
  assert.ok(Math.abs(tops.Align.top-tops.Size.top)<=2,tab+' '+JSON.stringify(tops));
  if(tops.Caption)assert.ok(tops.Caption.top>=tops.Align.bottom-1,tab+' Caption '+JSON.stringify(tops));
  await scene.screenshot({path:path.join(output,tab+'.png')});
  console.log('PASS: '+tab+' tab starts its groups at the top '+JSON.stringify(tops));
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close();}
