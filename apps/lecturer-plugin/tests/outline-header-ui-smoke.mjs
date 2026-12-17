/** Compiled-plugin header rendering in Chromium; no live Logseq writes. */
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
  await page.evaluate(()=>{if(!crypto.randomUUID)crypto.randomUUID=()=>{const a=crypto.getRandomValues(new Uint8Array(16));a[6]=(a[6]&15)|64;a[8]=(a[8]&63)|128;const s=[...a].map(x=>x.toString(16).padStart(2,'0')).join('');return s.slice(0,8)+'-'+s.slice(8,12)+'-'+s.slice(12,16)+'-'+s.slice(16,20)+'-'+s.slice(20);};window.__fixtureOptions={settings:{outlineMode:'minimal',nativeAuthoring:false,enableStyles:false}};});
  await page.addScriptTag({content:'(()=>{'+parts.join('\n')+'})();'});
  await page.evaluate(()=>{
    const original=logseq.provideStyle;
    logseq.provideStyle=s=>{original(s);let style=document.getElementById('fixture-'+s.key);if(!style){style=document.createElement('style');style.id='fixture-'+s.key;document.head.append(style);}style.textContent=s.style;};
  });
  await page.addScriptTag({content:await fs.readFile(path.join(root,'dist/index.js'),'utf8')});
  await page.waitForFunction(()=>document.getElementById('report').textContent.includes('Ready.'));
  await page.locator('#setup-status button[data-action=review]:visible').click();await page.locator('#confirm-install').click();
  await page.waitForFunction(()=>document.getElementById('report').textContent.includes('Installation complete.'));

  await page.evaluate(()=>{
    document.getElementById('app').hidden=true;
    const css=document.createElement('style');css.textContent='body{margin:0;padding:24px;background:#fff;color:#24282c;font:17px/1.5 Georgia,serif}main{max-width:920px;margin:auto}.block-body{padding:0 10px}.block-body h2{font-size:25px;margin:6px 0 12px}.block-body p{margin:5px 0 12px}.native-tag{float:right;font:14px system-ui;color:#4783ac}.sample-media{width:230px;max-width:100%;height:85px;border-radius:5px;background:linear-gradient(135deg,#f2f4f6,#dce7ed);display:flex;align-items:center;justify-content:center;color:#537184;font:15px system-ui}.block-children-container{margin-left:14px}';document.head.append(css);
    const g=__fixture.memory,all=[...g.entities.values()],tag=name=>all.find(e=>e.kind==='tag'&&e['block/title']==='ll.'+name),prop=key=>all.find(e=>e.apiKey==='logseq_lecturer_'+key);
    const choice=(key,label)=>all.find(e=>e.kind==='choice'&&e['block/parent']===prop(key)['db/id']&&e['block/title']===label)['db/id'];
    const pub=g.insert({'block/title':'Lecture','block/tags':[tag('Lecture')['db/id']]});
    const slide=g.insert({'block/title':'Begrenzte Aufgaben und klare Verantwortung','block/tags':[tag('Slide')['db/id']],'block/parent':pub['db/id'],'block/order':'a'});
    const hidden=g.insert({'block/title':'Media block','block/tags':[tag('Block')['db/id']],'block/parent':slide['db/id'],[prop('visibility')['db/ident']]:choice('visibility','Hidden')});
    const plain=g.insert({'block/title':'Plain block','block/tags':[tag('Block')['db/id']],'block/parent':slide['db/id']});
    const note=g.insert({'block/title':'Note','block/tags':[tag('Block.OutputNote')['db/id']],[prop('note_outputs')['db/ident']]:[choice('note_outputs','Presentation')]});
    const make=(id,node,content)=>{const h=document.createElement('section');h.className='ls-block';h.id=id;h.setAttribute('blockid',node['block/uuid']);h.innerHTML='<div class="block-body">'+content+'</div><div class="ls-properties-area"></div>';return h;};
    const main=document.createElement('main');main.id='header-fixture';document.body.append(main);
    main.append(make('note',note,'<span class="native-tag">#ll.Block.OutputNote</span><p>Projektanweisungen beschreiben Anforderungen und Tests. Die Laufzeit legt fest, welche Berechtigungen gelten.</p>'));
    const s=make('slide',slide,'<span class="native-tag">#ll.Slide</span><h2>2) Begrenzte Aufgaben und klare Verantwortung</h2>');main.append(s);
    const children=document.createElement('div');children.className='block-children-container';s.append(children);
    children.append(make('hidden',hidden,'<span class="native-tag">#ll.Block</span><div class="sample-media">Inhalt mit gesetzter Property</div>'),make('plain',plain,'<span class="native-tag">#ll.Block</span><div class="sample-media">Inhalt ohne Properties</div>'));
    logseq.updateSettings({enableStyles:true});
  });
  await page.waitForFunction(()=>document.querySelectorAll('#header-fixture .ll-outline-controls').length===4);
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('#slide > .ll-outline-controls .ll-type-label'),'::before').content.includes('Slide'));
  const layout=await page.evaluate(()=>['slide','hidden','plain','note'].map(id=>{
    const host=document.getElementById(id),root=host.querySelector(':scope > .ll-outline-controls'),line=root.querySelector('.ll-topline'),label=line.querySelector('.ll-type-label'),button=line.querySelector('.ll-mode-button'),summary=line.querySelector('.ll-value-summary');
    return {id,first:host.firstElementChild===root,headerHeight:root.getBoundingClientRect().height,bodyAfterHeader:host.querySelector('.block-body').getBoundingClientRect().top>=root.getBoundingClientRect().bottom-1,label:getComputedStyle(label,'::before').content,hostLabel:getComputedStyle(host,'::before').content,empty:summary.hidden,count:summary.children.length,buttonInHeader:button.getBoundingClientRect().top>=line.getBoundingClientRect().top&&button.getBoundingClientRect().bottom<=line.getBoundingClientRect().bottom+1};
  }));
  assert.ok(layout.every(x=>x.first&&x.bodyAfterHeader&&x.buttonInHeader));
  assert.ok(layout.every(x=>x.hostLabel==='none'));
  assert.equal(layout.find(x=>x.id==='plain').empty,true);assert.equal(layout.find(x=>x.id==='plain').count,0);assert.ok(layout.find(x=>x.id==='plain').headerHeight<32);
  assert.equal(layout.find(x=>x.id==='hidden').empty,false);
  console.log('PASS: styled labels, stored values and buttons share a header above the block; empty summaries reserve no row');
  // Logseq can replace the host class attribute while keeping plugin children.
  // Check the same frame, before the MutationObserver can repair anything.
  const rerender=await page.evaluate(()=>{
    const host=document.getElementById('slide'),root=host.querySelector(':scope > .ll-outline-controls');
    host.className='ls-block';
    const hostLabel=getComputedStyle(host,'::before').content;
    const inlineLabel=getComputedStyle(root.querySelector('.ll-type-label'),'::before').content;
    root.remove();
    const fallback=getComputedStyle(host,'::before').content;
    host.prepend(root);
    return {hostLabel,inlineLabel,fallback,restored:getComputedStyle(host,'::before').content};
  });
  assert.equal(rerender.hostLabel,'none','native class replacement must not duplicate the inline heading');
  assert.ok(rerender.inlineLabel.includes('Slide'));
  assert.ok(rerender.fallback.includes('Slide'),'detached controls must immediately restore the CSS fallback');
  assert.equal(rerender.restored,'none');
  console.log('PASS: native class replacement and header removal/remount keep exactly one heading in the same frame');
  await fs.mkdir(path.join(root,'output/playwright'),{recursive:true});
  await page.locator('#header-fixture').screenshot({path:path.join(root,'output/playwright/outline-header.png')});
  await page.click('#plain > .ll-outline-controls .ll-mode-button');
  await page.waitForSelector('#plain > .ll-outline-controls[data-ll-mode=edit] .ll-control-grid');
  assert.equal(await page.evaluate(()=>{const r=document.querySelector('#plain > .ll-outline-controls');return r.querySelector('.ll-control-grid').parentElement===r&&r.querySelector('.ll-topline .ll-mode-button')!==null;}),true);
  await page.click('#plain > .ll-outline-controls .ll-mode-button');
  await page.waitForSelector('#plain > .ll-outline-controls[data-ll-mode=minimal]');
  console.log('PASS: edit mode expands fields beneath the header and returns to a compact empty header');
  await page.setViewportSize({width:390,height:1000});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await page.locator('#header-fixture').screenshot({path:path.join(root,'output/playwright/outline-header-narrow.png')});
  await page.evaluate(()=>logseq.updateSettings({showLabels:false}));
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('#slide > .ll-outline-controls .ll-type-label')).display==='none');
  await page.evaluate(()=>logseq.updateSettings({showLabels:true,inlineControls:false}));
  await page.waitForFunction(()=>!document.querySelector('#header-fixture .ll-outline-controls'));
  await page.waitForFunction(()=>getComputedStyle(document.getElementById('slide'),'::before').content.includes('Slide'));
  assert.equal(await page.locator('#header-fixture .ll-outline-header-host').count(),0);
  console.log('PASS: narrow layout fits; label visibility and CSS-only fallback restore correctly');
  assert.deepEqual(errors,[]);
}finally{await browser.close();}
