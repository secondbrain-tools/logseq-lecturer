/** Actual compiled plugin with delayed API reads and virtualized-host fixtures.
 * Run after npm run build. Uses the same SDK fixture as the editor smoke test. */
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
  await page.addScriptTag({content:await fs.readFile(path.join(root,'dist/index.js'),'utf8')});
  await page.waitForFunction(()=>document.getElementById('report').textContent.includes('Ready.'));
  await page.locator('#setup-status button[data-action=review]:visible').click();await page.locator('#confirm-install').click();
  await page.waitForFunction(()=>document.getElementById('report').textContent.includes('Installation complete.'));
  await page.evaluate(()=>{
    const memory=__fixture.memory,tag=[...memory.entities.values()].find(e=>e.kind==='tag'&&e['block/title']==='ll.Block');
    const area=document.createElement('main');area.id='scroll-fixture';document.body.append(area);document.getElementById('app').hidden=true;
    window.__nodes=Array.from({length:60},(_,i)=>memory.insert({'block/title':'Block '+i,'block/tags':[tag['db/id']]}));
    window.__mount=(nodes)=>{area.replaceChildren(...nodes.map(node=>{const host=document.createElement('section');host.className='ls-block';host.setAttribute('blockid',node['block/uuid']);host.innerHTML='<div class="block-content-wrapper">Text</div><div class="ls-properties-area"></div>';return host;}));};
    window.__reads=0;const query=logseq.DB.datascriptQuery;
    logseq.DB.datascriptQuery=async(...args)=>{__reads++;await new Promise(r=>setTimeout(r,15));return query(...args);};
    __mount(__nodes.slice(0,1));
  });
  // Warm the schema inventory first; installation performs hundreds of definition
  // reads that are unrelated to scrolling an already-open document.
  await page.waitForFunction(()=>document.querySelectorAll('#scroll-fixture .ll-outline-controls').length===1);
  await page.evaluate(()=>{__reads=0;window.__started=performance.now();__mount(__nodes);});
  await page.waitForFunction(()=>document.querySelectorAll('#scroll-fixture .ll-outline-controls').length===60);
  const initial=await page.evaluate(()=>({elapsedMs:Math.round(performance.now()-__started),queries:__reads}));
  assert.ok(initial.queries<30,`Unexpected repeated reads: ${initial.queries}`);
  console.log('PASS: 60 newly mounted hosts with 15ms simulated query latency',JSON.stringify(initial));
  // Let any pending refresh settle, then verify that removed plugin controls
  // return in the MutationObserver microtask, without waiting for a slow read.
  const restored=await page.evaluate(async()=>{
    const host=document.querySelector('#scroll-fixture .ls-block'),root=host.querySelector('.ll-outline-controls');root.dataset.testDraft='preserved';
    root.remove();await new Promise(r=>queueMicrotask(r));
    return {same:host.querySelector('.ll-outline-controls')===root,draft:root.dataset.testDraft};
  });
  assert.deepEqual(restored,{same:true,draft:'preserved'});console.log('PASS: removed controls restore before another API round trip');
  await page.evaluate(()=>__mount(__nodes.slice(30)));
  await page.waitForFunction(()=>document.querySelectorAll('#scroll-fixture .ll-outline-controls').length===30);
  assert.equal(await page.evaluate(()=>[...document.querySelectorAll('#scroll-fixture .ls-block')].every(h=>h.getAttribute('blockid')===h.querySelector('.ll-outline-controls')?.dataset.llNode)),true);
  console.log('PASS: replacing the virtualized host window mounts the correct controls');
  await page.evaluate(()=>{
    const memory=__fixture.memory;
    const tag=name=>[...memory.entities.values()].find(e=>e.kind==='tag'&&e['block/title']==='ll.'+name)['db/id'];
    const lecture=memory.insert({'block/name':'lecture','block/tags':[tag('Lecture')]});
    const chapter=memory.insert({'block/parent':lecture['db/id'],'block/tags':[tag('Chapter')]});
    const slide=memory.insert({'block/parent':chapter['db/id'],'block/title':'New Slide'});
    window.mountContent=()=>{
      const content=window.__content??=memory.insert({'block/parent':slide['db/id'],'block/title':'Demo'});
      const host=document.createElement('section');
      host.className='ls-block';
      host.setAttribute('blockid',content['block/uuid']);
      host.innerHTML='<div style="display:flex" class="block-main-container"><textarea>Draft</textarea></div>';
      document.getElementById('scroll-fixture').replaceChildren(host);
    };
    window.mountSlide=()=>{
      const row=document.createElement('section');
      row.className='ls-block';
      row.setAttribute('blockid',slide['block/uuid']);
      row.innerHTML='<div class="block-main-container">New Slide</div>';
      document.getElementById('scroll-fixture').replaceChildren(row);
    };
    const write=logseq.Editor.addBlockTag;
    logseq.Editor.addBlockTag=(...args)=>new Promise(resolve=>{window.finishTag=()=>resolve(write(...args));});
    mountSlide();
  });
  const action=page.locator('#scroll-fixture .ll-tag-action');
  await action.click({timeout:10000});
  await page.waitForFunction(()=>window.finishTag,null,{timeout:10000});
  const pending=await page.evaluate(async()=>{
    const reads=__reads;
    mountSlide();
    await new Promise(resolve=>queueMicrotask(resolve));
    const button=document.querySelector('#scroll-fixture .ll-tag-action');
    return {disabled:button?.disabled,busy:button?.getAttribute('aria-busy'),reads:__reads-reads};
  });
  assert.deepEqual(pending,{disabled:true,busy:'true',reads:0});
  await page.evaluate(()=>finishTag());
  await action.waitFor({state:'detached',timeout:10000});
  console.log('PASS: a replacement row restores the pending Slide without waiting for the locked graph');
  await page.setViewportSize({width:284,height:320});
  await page.evaluate(()=>{
    document.body.style.margin='0';
    document.querySelector('#scroll-fixture').style.paddingTop='235px';
    window.finishTag=null;
    mountContent();
  });
  const toggle=page.locator('#scroll-fixture .ll-type-toggle'),menu=page.locator('.ll-type-menu');
  const item=name=>menu.getByRole('menuitem',{name,exact:true});
  await toggle.waitFor({timeout:10000});
  const field=page.locator('#scroll-fixture textarea');
  await field.fill('Draft in progress');
  const before=await field.boundingBox();
  await toggle.hover();
  assert.equal(await menu.count(),0);
  assert.deepEqual(await field.boundingBox(),before);
  await toggle.press('Enter');
  assert.equal(await item('Text').evaluate(b=>b===document.activeElement),true);
  assert.deepEqual(await menu.locator('button').evaluateAll(bs=>bs.map(b=>b.getAttribute('aria-label')||b.textContent)),
    ['Text','Group','Quote','Table','Browser','Browser Pane','App Component','More types…']);
  await page.keyboard.press('ArrowDown');
  assert.equal(await item('Group').evaluate(b=>b===document.activeElement),true);
  await page.keyboard.press('End');
  await page.keyboard.press('Space');
  await item('Bibliography').waitFor({timeout:2000});
  assert.equal(await item('Logo').count(),0);
  await page.keyboard.press('Escape');
  assert.equal(await item('More types…').evaluate(b=>b===document.activeElement),true);
  await page.keyboard.press('Escape');
  assert.equal(await toggle.evaluate(b=>b===document.activeElement),true);
  for(const [theme,color] of [['light','rgb(245, 245, 245)'],['dark','rgb(32, 32, 32)']]){
    await page.evaluate(([theme,color])=>{
      document.documentElement.dataset.theme=theme;
      document.querySelector('.block-main-container').style.setProperty('--ls-secondary-background-color',color);
    },[theme,color]);
    await toggle.click();
    assert.equal(await menu.evaluate(el=>getComputedStyle(el).backgroundColor),color);
    const box=await menu.boundingBox();
    assert.ok(box.x>=0 && box.y>=0 && box.x+box.width<=284 && box.y+box.height<=320);
    await item('Browser').hover();
    assert.equal(await action.evaluate(b=>getComputedStyle(b).opacity),'1');
    await page.keyboard.press('Escape');
  }
  await page.setViewportSize({width:900,height:850});
  await toggle.click();
  await field.click();
  assert.equal(await menu.count(),0);
  assert.equal(await field.inputValue(),'Draft in progress');
  assert.equal(await page.evaluate(()=>window.finishTag),null);
  await toggle.click();
  await page.evaluate(()=>mountContent());
  await menu.waitFor({state:'detached',timeout:3000});
  await toggle.click();
  await item('Browser').click();
  await page.waitForFunction(()=>window.finishTag,null,{timeout:10000});
  assert.equal(await action.getAttribute('aria-label'),'Setting as Browser…');
  assert.equal(await toggle.isDisabled(),true);
  await page.evaluate(()=>mountContent());
  assert.equal(await action.getAttribute('aria-label'),'Setting as Browser…');
  assert.equal(await toggle.isDisabled(),true);
  await page.evaluate(()=>finishTag());
  await action.waitFor({state:'detached',timeout:10000});
  assert.equal(await toggle.count(),0);
  console.log('PASS: type menu order, themes, viewport, focus, unchanged draft, remount and pending Browser');
  assert.deepEqual(errors,[]);
}finally{await browser.close();}
