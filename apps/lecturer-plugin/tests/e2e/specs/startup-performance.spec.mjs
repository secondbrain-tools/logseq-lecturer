import {test,expect} from '@playwright/test';
import path from 'node:path';
import {withHost,outputRoot,writeJson} from '../runtime.mjs';
import {initializeGraph,readyHost,call} from '../host.mjs';
import {ensureLayoutSchema} from '../schema-fixture.mjs';
import {instrumentPerformance,summarizePhase} from '../performance-probe.mjs';
import definition from '../../../config/schema.js';
import {resolveSchema,entityUuid,uuidV5} from '../../../src/model.js';
const fullCatalogue=process.env.LOGSEQ_E2E_FULL_CATALOGUE==='1';
const namespace='6ba7b811-9dad-11d1-80b4-00c04fd430c8';

test('measure cold schema/style initialization separately from first and cached scrolling',async()=>{
  test.setTimeout(300_000);
  await withHost(async context=>{
    const {page}=context;let ready=await initializeGraph(context),frame=ready.frame;
    await frame.evaluate(()=>window.logseq.updateSettings({outlineMode:'auto',nativeAuthoring:false,enableStyles:true,showLabels:true}));
    const schema=await resolveSchema(definition);await ensureLayoutSchema(frame,schema);
    if(fullCatalogue){
      console.log('Preparing all production tag/property definitions (without unrelated choice installation)');
      for(const spec of schema.tags)if(!await call(frame,'Editor','getTag',spec.uuid))await call(frame,'Editor','createTag','ll.'+spec.name,{uuid:spec.uuid});
      for(const [i,spec]of schema.properties.entries()){
        if(!await call(frame,'Editor','getProperty',spec.apiKey))await call(frame,'Editor','upsertProperty',spec.apiKey,{type:spec.type,cardinality:spec.cardinality,hide:false},{name:spec.apiKey});
        if(i%50===49)console.log('Native catalogue definitions ready:',i+1);
      }
    }
    const blockTag=schema.tags.find(t=>t.key==='block');
    if(!await call(frame,'Editor','getTag',blockTag.uuid))await call(frame,'Editor','createTag','ll.'+blockTag.name,{uuid:blockTag.uuid});
    const title='Extension E2E · Startup and scrolling';
    const publication=await call(frame,'Editor','getPage',title)||await call(frame,'Editor','createPage',title,{}, {createFirstBlock:false,redirect:false});
    await call(frame,'Editor','addBlockTag',entityUuid(publication),schema.tags.find(t=>t.key==='publication').uuid);
    const uuids=[];const slides=[];
    for(let i=0;i<12;i++){
      const id=await uuidV5('extension-perf:slide:'+i,namespace);slides.push(id);uuids.push(id);
      if(!await call(frame,'Editor','getBlock',id)){
        await call(frame,'Editor','insertBlock',entityUuid(publication),'Performance slide '+(i+1),{sibling:false,end:true,customUUID:id});
        await call(frame,'Editor','addBlockTag',id,schema.tags.find(t=>t.key==='slide').uuid);
      }
      for(let j=0;j<6;j++){
        const child=await uuidV5('extension-perf:child:'+i+':'+j,namespace);uuids.push(child);
        if(!await call(frame,'Editor','getBlock',child)){
          await call(frame,'Editor','insertBlock',id,`Example ${i+1}.${j+1}: Native content with enough text to reveal scrolling, staged children and inline controls.`,{sibling:false,end:true,customUUID:child});
          await call(frame,'Editor','addBlockTag',child,blockTag.uuid);
        }
      }
      if(i%4===3)console.log('Native performance fixture ready:',i+1,'slides');
    }
    await call(frame,'App','pushState','page',{name:entityUuid(publication)});
    await frame.evaluate(()=>{window.logseq.updateSettings({nativeAuthoring:true});window.logseq.hideMainUI();});
    // Reset native scrolling before the reload so repeated runs start at the top.
    await page.evaluate(()=>{for(const el of document.querySelectorAll('div'))if(el.scrollHeight>el.clientHeight+100&&['auto','scroll'].includes(getComputedStyle(el).overflowY))el.scrollTop=0;});
    await page.addInitScript(({uuids})=>{
      if(window.top!==window)return;
      const known=new Set(uuids),active=new Map();
      const data=window.__lecturerPagePerf={phase:'cold',visits:[],origin:performance.timeOrigin};
      const tick=()=>{
        const now=performance.timeOrigin+performance.now(),visible=new Set();
        for(const host of document.querySelectorAll('.ls-block[blockid]')){
          const uuid=host.getAttribute('blockid');if(!known.has(uuid))continue;
          const rect=host.getBoundingClientRect();if(rect.bottom<=0||rect.top>=innerHeight||rect.width<=0)continue;
          visible.add(uuid);let visit=active.get(uuid);
          if(!visit||visit.host!==host){visit={uuid,host,phase:data.phase,nativeAt:now};active.set(uuid,visit);data.visits.push(visit);}
          const root=[...host.children].find(n=>n.classList.contains('ll-outline-controls'));
          if(root&&root.querySelector('.ll-mode-button')&&visit.controlsAt==null)visit.controlsAt=now;
          if(getComputedStyle(host).getPropertyValue('--ll-outline-label-display').trim()&&visit.cssAt==null)visit.cssAt=now;
        }
        for(const id of active.keys())if(!visible.has(id))active.delete(id);
        requestAnimationFrame(tick);
      };requestAnimationFrame(tick);
    },{uuids});
    const coldStart=Date.now();await page.reload({waitUntil:'domcontentloaded'});ready=await readyHost(context);frame=ready.frame;
    await frame.evaluate(()=>window.logseq.hideMainUI());
    await page.waitForFunction(()=>__lecturerPagePerf?.visits.some(v=>v.controlsAt&&v.cssAt),undefined,{timeout:fullCatalogue?120_000:45_000});
    // Include any second pass after initial staged rendering, not just one icon.
    await frame.waitForFunction(()=>!__lecturerPerf.records.some(r=>!r.end&&['SchemaInstaller.inventory','OutlineControls.refresh','StyleController.refresh','AuthoringController.prime'].includes(r.kind)),undefined,{timeout:fullCatalogue?120_000:45_000});
    const coldEnd=Date.now();console.log('Cold initialization including native page restore:',coldEnd-coldStart,'ms');
    const phases=[{name:'cold',start:coldStart,end:coldEnd}];
    const scroller=await page.evaluate(uuid=>{
      const host=document.querySelector(`.ls-block[blockid="${uuid}"]`);let node=host?.parentElement;
      while(node){if(node.scrollHeight>node.clientHeight+100&&['auto','scroll'].includes(getComputedStyle(node).overflowY)){node.dataset.lecturerPerfScroller='true';return {height:node.scrollHeight,viewport:node.clientHeight};}node=node.parentElement;}
      throw new Error('Could not identify the native document scroll container');
    },slides[0]);
    async function scrollPhase(name,toBottom){
      const start=Date.now();await page.evaluate(name=>{__lecturerPagePerf.phase=name;},name);
      for(let i=1;i<=8;i++){
        await page.evaluate(({fraction,toBottom})=>{const el=document.querySelector('[data-lecturer-perf-scroller]');el.scrollTop=(el.scrollHeight-el.clientHeight)*(toBottom?fraction:1-fraction);},{fraction:i/8,toBottom});
        await page.waitForTimeout(120);
      }
      await page.waitForTimeout(500);const end=Date.now();phases.push({name,start,end});
    }
    await scrollPhase('firstScrollDown',true);await scrollPhase('cachedScrollUp',false);await scrollPhase('cachedScrollDown',true);
    const records=await frame.evaluate(()=>__lecturerPerf.records),visits=await page.evaluate(()=>__lecturerPagePerf.visits.map(({host,...data})=>data));
    const results=phases.map(phase=>{
      const items=visits.filter(v=>v.phase===phase.name),lag=key=>items.filter(v=>v[key]!=null).map(v=>v[key]-v.nativeAt).sort((a,b)=>a-b),controls=lag('controlsAt'),css=lag('cssAt');
      return {...phase,durationMs:phase.end-phase.start,visibleVisits:items.length,controlsLagMs:{median:Math.round(controls[Math.floor(controls.length/2)]??0),max:Math.round(controls.at(-1)??0)},cssLagMs:{median:Math.round(css[Math.floor(css.length/2)]??0),max:Math.round(css.at(-1)??0)},operations:summarizePhase(records,phase.start,phase.end)};
    });
    await page.screenshot({path:path.join(outputRoot,'startup-performance.png')});
    await writeJson(path.join(outputRoot,fullCatalogue?'startup-performance-full-catalogue.json':'startup-performance-result.json'),{host:ready.host,build:ready.build,instrumentation:context.config.instrumentation,fixture:{slides:12,childrenPerSlide:6,totalNodes:uuids.length,catalogue:fullCatalogue?'All 21 tags and 214 properties; seven native Layout choices; other properties have no fixture values/choices':'3 tags, one layout property and its choices; production schema enumeration unchanged',nativeAuthoring:true,observedCatalogues:records.filter(r=>r.inventory).map(r=>r.inventory)},scroller,results,records,visits});
    expect(records.some(r=>r.kind==='SchemaInstaller.inventory'&&r.end)).toBe(true);
    const observed=records.find(r=>r.inventory)?.inventory;
    expect(records.find(r=>r.inventory).schemaMismatches).toEqual([]);
    if(fullCatalogue){expect(observed.tags).toBe(schema.tags.length);expect(observed.properties).toBe(schema.properties.length);}
    expect(observed.choices).toBeGreaterThanOrEqual(schema.properties.find(p=>p.key==='slide_layout').choices.length);
    expect(results[0].visibleVisits).toBeGreaterThan(0);
    for(const result of results)console.log('PERF',JSON.stringify(result));
  },{name:'startup-performance',instrumentBundle:instrumentPerformance});
});
