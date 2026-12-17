/** Diagnostic only: compiled plugin with late nested blocks/native labels.
 * Exposes a controller in an in-memory copy of the bundle; does not change dist
 * or live Logseq data. Asserts local DOM reconciliation and independent child rendering.
 * Run after build with PLAYWRIGHT_MODULE / CHROMIUM_PATH if needed.
 * Writes observations to output/playwright/nested-outline-diagnostic.json.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const parts=await Promise.all(['src/sha1.js','src/conditions.js','src/model.js','tests/mock-gateway.js','tests/browser-fixture.js'].map(async name=>(await fs.readFile(path.join(root,name),'utf8')).replace(/^import .*?;\n/gm,'').replace(/^export /gm,'')));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox']});
const page=await browser.newPage();page.setDefaultTimeout(90000);
const reports={};
const errors=[];page.on('pageerror',e=>errors.push(String(e)));
try{
  await page.setContent('<!doctype html><html><head></head><body></body></html>');
  await page.evaluate(()=>{if(!crypto.randomUUID)crypto.randomUUID=()=>{const a=crypto.getRandomValues(new Uint8Array(16));a[6]=(a[6]&15)|64;a[8]=(a[8]&63)|128;const s=[...a].map(x=>x.toString(16).padStart(2,'0')).join('');return s.slice(0,8)+'-'+s.slice(8,12)+'-'+s.slice(12,16)+'-'+s.slice(16,20)+'-'+s.slice(20);};window.__fixtureOptions={settings:{outlineMode:'minimal',nativeAuthoring:false,enableStyles:false}};});
  await page.addScriptTag({content:'(()=>{'+parts.join('\n')+'})();'});
  await page.addScriptTag({content:(await fs.readFile(path.join(root,'dist/index.js'),'utf8')).replace('outline.start();','globalThis.__probeOutline=outline;outline.start();')});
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

  await page.waitForFunction(()=>document.querySelectorAll('#scroll-fixture .ll-outline-controls').length===1);
  await page.evaluate(()=>{
    const c=__probeOutline,original=c.refresh.bind(c);window.__trace=[];
    c.refresh=async(...args)=>{
      if(c.running)return original(...args);
      const run={start:performance.now(),hosts:[...document.querySelectorAll('#scroll-fixture .ls-block')].map(h=>h.id),reads:__reads};__trace.push(run);
      try{return await original(...args);}finally{run.end=performance.now();run.queries=__reads-run.reads;run.controls=document.querySelectorAll('#scroll-fixture .ll-outline-controls').length;}
    };
    window.__times={};const observe=new MutationObserver(()=>{
      for(const h of document.querySelectorAll('#scroll-fixture .ls-block')){
        if(!__times[h.id])__times[h.id]={native:performance.now()};
        if(h.querySelector(':scope > .ll-outline-controls')&&!__times[h.id].custom)__times[h.id].custom=performance.now();
      }
    });observe.observe(document.getElementById('scroll-fixture'),{childList:true,subtree:true});
    window.__nested=(childCount,delay)=>{
      __trace.length=0;__times={};__reads=0;
      const g=__fixture.memory;for(const [id,e]of g.entities)if(e.diagnostic)g.entities.delete(id);
      const all=[...g.entities.values()],tag=name=>all.find(e=>e.kind==='tag'&&e['block/title']==='ll.'+name);
      const publication=g.insert({diagnostic:true,'block/title':'Diagnostic pub','block/tags':[tag('Lecture')['db/id']]});
      const slide=g.insert({diagnostic:true,'block/title':'Diagnostic slide','block/tags':[tag('Slide')['db/id']],'block/parent':publication['db/id'],'block/order':'a'});
      const p=all.find(e=>e.apiKey==='logseq_lecturer_visibility');
      const host=(node,id)=>{const h=document.createElement('section');h.className='ls-block';h.id=id;h.setAttribute('blockid',node['block/uuid']);h.innerHTML='<div class="block-content-wrapper">Title</div><div class="ls-properties-area"><div class="property-pair" data-property-title="'+p['block/title']+'"><span class="property-k">'+p['block/title']+'</span>Native value</div></div><div class="block-children-container"></div>';return h;};
      const children=Array.from({length:childCount},(_,i)=>g.insert({diagnostic:true,'block/title':'Child '+i,'block/tags':[tag('Block')['db/id']],'block/parent':slide['db/id'],'block/order':String(i)}));
      // Data exists before scrolling reveals it; only DOM mounting is delayed.
      c.dataChanged();
      const root=host(slide,'slide');document.getElementById('scroll-fixture').replaceChildren(root);
      setTimeout(()=>{for(const [i,node]of children.entries())root.querySelector('.block-children-container').append(host(node,'child-'+i));},delay);

    };
  });
  for(const delay of [0,40,120]){
    await page.evaluate(delay=>__nested(36,delay),delay);
    await page.waitForFunction(()=>document.querySelectorAll('#scroll-fixture .ll-outline-controls').length===37);
    await page.waitForTimeout(250);
    const report=await page.evaluate(()=>({times:Object.fromEntries(Object.entries(__times).map(([k,v])=>[k,{lag:Math.round(v.custom-v.native)}])),runs:__trace.map(t=>({hosts:t.hosts.length,duration:Math.round(t.end-t.start),queries:t.queries})),reads:__reads}));
    reports['nestedDelay'+delay]=report;console.log('NESTED delay='+delay,JSON.stringify({slideLag:report.times.slide.lag,childLag:report.times['child-0'].lag,runs:report.runs,reads:report.reads}));
  }
  const repeated=await page.evaluate(async()=>{
    __trace.length=0;__reads=0;const child=document.getElementById('child-20'),root=child.querySelector(':scope > .ll-outline-controls');
    const area=child.querySelector(':scope > .ls-properties-area'),row=area.querySelector('.property-pair').cloneNode(true);row.classList.remove('ll-outline-native-duplicate');
    const start=performance.now();area.replaceChildren(row);
    await new Promise(resolve=>{const o=new MutationObserver(()=>{if(row.classList.contains('ll-outline-native-duplicate')){o.disconnect();resolve();}});o.observe(row,{attributes:true});});
    return {lag:Math.round(performance.now()-start),sameRoot:root===child.querySelector(':scope > .ll-outline-controls'),reads:__reads,runs:__trace.map(t=>({hosts:t.hosts.length,duration:Math.round(t.end-t.start),queries:t.queries}))};
  });reports.rowReplacement=repeated;console.log('NATIVE ROW REPLACEMENT',JSON.stringify(repeated));

  const labelLate=await page.evaluate(async()=>{
    const c=__probeOutline,host=document.getElementById('child-20'),area=host.querySelector(':scope > .ls-properties-area');
    const row=document.createElement('div');row.className='property-pair';row.innerHTML='<span class="property-key-inner"><span class="property-k"></span></span>Native value';area.replaceChildren(row);
    await new Promise(r=>setTimeout(r,500));
    const before=__reads;
    row.querySelector('.property-k').textContent=[...__fixture.memory.entities.values()].find(e=>e.apiKey==='logseq_lecturer_visibility')['block/title'];
    await new Promise(r=>setTimeout(r,300));
    return {hidden:row.classList.contains('ll-outline-native-duplicate'),queriesAfterLabel:__reads-before,controlPresent:!!host.querySelector(':scope > .ll-outline-controls')};
  });
  reports.lateLabel=labelLate;console.log('LATE PROPERTY LABEL',JSON.stringify(labelLate));
  const disclosure=await page.evaluate(async()=>{
    const host=document.getElementById('child-20'),area=host.querySelector(':scope > .ls-properties-area');
    const managed=area.querySelector('.property-pair'),foreign=document.createElement('div');foreign.className='property-pair';foreign.dataset.propertyTitle='Unrelated user property';foreign.textContent='Preserved native editor';
    const toggle=document.createElement('button');toggle.className='hidden-properties-toggle-key';toggle.setAttribute('aria-expanded','true');area.prepend(toggle);area.append(foreign);
    await new Promise(r=>queueMicrotask(r));
    const openVisible=!managed.classList.contains('ll-outline-native-duplicate'),foreignVisible=!foreign.classList.contains('ll-outline-native-duplicate');
    toggle.setAttribute('aria-expanded','false');await new Promise(r=>queueMicrotask(r));
    const closedHidden=managed.classList.contains('ll-outline-native-duplicate');
    managed.setAttribute('data-property-title','Another user property');await new Promise(r=>queueMicrotask(r));
    return {openVisible,foreignVisible,closedHidden,changedIdentityVisible:!managed.classList.contains('ll-outline-native-duplicate')};
  });
  assert.deepEqual(disclosure,{openVisible:true,foreignVisible:true,closedHidden:true,changedIdentityVisible:true});
  reports.nativeDisclosure=disclosure;console.log('NATIVE DISCLOSURE AND FOREIGN FIELDS',JSON.stringify(disclosure));
  await page.evaluate(()=>{
    const gateway=__probeOutline.gateway,original=gateway.taggedNodes;gateway.taggedNodes=async(...args)=>{await new Promise(r=>setTimeout(r,300));return original.apply(gateway,args);};
    __nested(36,40);
  });
  await page.waitForFunction(()=>document.querySelectorAll('#scroll-fixture .ll-outline-controls').length===37);
  const blocked=await page.evaluate(()=>({slideLagMs:Math.round(__times.slide.custom-__times.slide.native),childLagMs:Math.round(__times['child-0'].custom-__times['child-0'].native),runs:__trace.map(t=>({hosts:t.hosts.length,duration:Math.round(t.end-t.start),queries:t.queries}))}));
  reports.slowSlideLookup=blocked;console.log('SLOW SLIDE LOOKUP +300ms',JSON.stringify(blocked));
  assert.equal(repeated.reads,0,'native DOM replacement must not reread graph data');
  assert.equal(labelLate.hidden,true,'late property-label text must be recognized');
  assert.equal(labelLate.queriesAfterLabel,0);
  assert.ok(blocked.childLagMs<blocked.slideLagMs,'slow slide ordering must not block child controls');
  assert.deepEqual(errors,[]);
  reports.errors=errors;reports.fixture={databaseQueryLatencyMs:15,childCount:36,liveLogseq:false};
  await fs.mkdir(path.join(root,'output/playwright'),{recursive:true});
  await fs.writeFile(path.join(root,'output/playwright/nested-outline-diagnostic.json'),JSON.stringify(reports,null,2)+'\n');
  console.log('ERRORS',JSON.stringify(errors));
}finally{await browser.close();}
