import {test,expect} from '@playwright/test';
import path from 'node:path';
import {withHost,outputRoot,writeJson} from '../runtime.mjs';
import {initializeGraph,readyHost,call} from '../host.mjs';
import {ensureRibbonSchema} from '../schema-fixture.mjs';
import definition from '../../../config/schema.js';
import {resolveSchema,entityUuid,attr} from '../../../src/model.js';

// Lecturer derives the deep-link graph name the same way (app.ui.ui_calls.UiCalls.logseq_graph_name).
const graphName=graphPath=>{const parts=String(graphPath||'').replaceAll('\\','/').split('/').filter(Boolean);let name=parts.at(-1)??'';if(name.includes('.')&&parts.length>1)name=parts.at(-2);return name.replace(/^logseq_db_/,'');};

async function fixture(context){
  const {page}=context;let ready=await initializeGraph(context),frame=ready.frame;
  const schema=await resolveSchema(definition),tag=k=>schema.tags.find(t=>t.key===k);
  await frame.evaluate(()=>window.logseq.updateSettings({outlineMode:'edit',nativeAuthoring:false,enableStyles:false,showSlideReferences:true}));
  if(!await call(frame,'Editor','getTag',tag('chapter').uuid))await call(frame,'Editor','createTag','ll.'+tag('chapter').name,{uuid:tag('chapter').uuid});
  await ensureRibbonSchema(frame,schema,[]);await page.reload({waitUntil:'domcontentloaded'});ready=await readyHost(context);frame=ready.frame;
  const pub=await call(frame,'Editor','createPage','Slide references '+Date.now(),{},{createFirstBlock:false,redirect:false});
  await call(frame,'Editor','addBlockTag',entityUuid(pub),tag('publication').uuid);
  const insert=async(parent,title,kind)=>{const row=await call(frame,'Editor','insertBlock',entityUuid(parent),title,{sibling:false,end:true});await call(frame,'Editor','addBlockTag',entityUuid(row),tag(kind).uuid);return row;};
  const c1=await insert(pub,'Introduction','chapter'),c2=await insert(pub,'Architecture','chapter');
  const slides={intro:await insert(c1,'Intro','slide'),goals:await insert(c1,'Goals','slide'),components:await insert(c2,'Components','slide'),interfaces:await insert(c2,'Interfaces','slide')};
  await call(frame,'App','pushState','page',{name:entityUuid(pub)});await frame.evaluate(()=>window.logseq.hideMainUI());
  return {ready,frame,tag,pub,slides};
}

test('Slide reference badges follow native outline order without graph writes',async()=>{
 test.setTimeout(240_000);
 await withHost(async context=>{
  const {page}=context;const {ready,frame,tag,slides}=await fixture(context);
  const badge=row=>page.locator(`.ls-block[blockid="${entityUuid(row)}"]`).first().locator(':scope > .ll-outline-controls .ll-slide-reference');
  const expectRefs=async pairs=>{for(const [row,n] of pairs){await expect(badge(row)).toHaveText('S'+n,{timeout:20_000});await expect(badge(row)).toHaveAttribute('aria-label','Slide reference '+n);}};
  await expectRefs([[slides.intro,1],[slides.goals,2],[slides.components,3],[slides.interfaces,4]]);
  const read=async rows=>Promise.all(rows.map(async row=>{const r=await call(frame,'DB','datascriptQuery',`[:find (pull ?e [*]) :in $ :where [?e :block/uuid #uuid "${entityUuid(row)}"]]`);return r[0][0];}));
  const before=await read(Object.values(slides));await page.waitForTimeout(1500);
  expect(await read(Object.values(slides))).toEqual(before);
  for(const row of before)expect(Object.keys(row).some(k=>/slide.?ref/i.test(k))).toBe(false);

  // Insert a Slide between Intro and Goals.
  const scope=await call(frame,'Editor','insertBlock',entityUuid(slides.intro),'Scope',{sibling:true});await call(frame,'Editor','addBlockTag',entityUuid(scope),tag('slide').uuid);
  await expectRefs([[slides.intro,1],[scope,2],[slides.goals,3],[slides.components,4],[slides.interfaces,5]]);
  // Move Interfaces before Intro.
  await call(frame,'Editor','moveBlock',entityUuid(slides.interfaces),entityUuid(slides.intro),{before:true});
  await expectRefs([[slides.interfaces,1],[slides.intro,2],[scope,3],[slides.goals,4],[slides.components,5]]);
  const afterMove=await read([slides.goals,slides.components]);
  expect(afterMove.map(r=>attr(r,'block/title'))).toEqual(['Goals','Components']);

  await frame.evaluate(()=>window.logseq.updateSettings({showSlideReferences:false}));
  await expect(page.locator('.ll-slide-reference')).toHaveCount(0,{timeout:20_000});
  expect(await read([slides.goals,slides.components])).toEqual(afterMove);
  await frame.evaluate(()=>window.logseq.updateSettings({showSlideReferences:true}));
  await expectRefs([[slides.goals,4]]);
  await page.screenshot({path:path.join(outputRoot,'slide-reference.png')});
  await writeJson(path.join(outputRoot,'slide-reference.json'),{host:ready.host,build:ready.build,graphPath:ready.graph.path,graphName:graphName(ready.graph.path)});
 },{name:'slide-reference'});
});

test('Spike: a logseq:// block link navigates to the block in the running host',async()=>{
 test.setTimeout(240_000);
 await withHost(async context=>{
  const {page,app}=context;const {ready,frame,slides}=await fixture(context);
  const target=entityUuid(slides.components),name=graphName(ready.graph.path);
  const url='logseq://graph/'+encodeURIComponent(name)+'?block-id='+target;
  const before=page.url();
  // Deliver the URL the way the OS hands it to a running single instance.
  const delivered=await app.evaluate(({app},url)=>({secondInstance:app.emit('second-instance',{},['logseq',url],process.cwd()),openUrl:app.emit('open-url',{preventDefault(){}},url)}),url);
  let navigated=false,route='';
  const deadline=Date.now()+15_000;
  while(Date.now()<deadline){
    route=page.url();
    const zoomed=await page.locator(`.ls-block[blockid="${target}"]`).count();
    if(route!==before&&(route.includes(target)||zoomed)){navigated=true;break;}
    await page.waitForTimeout(250);
  }
  await page.screenshot({path:path.join(outputRoot,'slide-reference-deeplink.png')});
  await writeJson(path.join(outputRoot,'slide-reference-deeplink.json'),{url,graphPath:ready.graph.path,graphName:name,current:await call(frame,'App','getCurrentGraph'),delivered,before,route,navigated});
  expect(navigated,`Logseq did not navigate for ${url}; final route ${route}`).toBe(true);
 },{name:'slide-reference-deeplink'});
});
