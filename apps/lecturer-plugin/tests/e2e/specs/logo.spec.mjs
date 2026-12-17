import {test,expect} from '@playwright/test';
import {withHost} from '../runtime.mjs';
import {initializeGraph,readyHost,call} from '../host.mjs';
import {ensureRibbonSchema} from '../schema-fixture.mjs';
import {showField,fieldSelect} from '../ribbon-ui.mjs';
import definition from '../../../config/schema.js';
import {resolveSchema,entityUuid,entityId,attr,referenceIds} from '../../../src/model.js';

// place-logos-in-template-slots: an image under a Design profile becomes a Logo through native writes.
test('Logo is offered under a Design profile only, keeps the image and stores its two fields',async()=>{
 await withHost(async context=>{
  const {page}=context;let ready=await initializeGraph(context),frame=ready.frame;
  const schema=await resolveSchema(definition),tag=k=>schema.tags.find(t=>t.key===k),prop=k=>schema.properties.find(p=>p.key===k);
  await frame.evaluate(()=>window.logseq.updateSettings({outlineMode:'edit',nativeAuthoring:false,enableStyles:false}));
  await ensureRibbonSchema(frame,schema,['logo_use','logo_slides']);
  for(const key of ['design-profile','logo'])if(!await call(frame,'Editor','getTag',tag(key).uuid))await call(frame,'Editor','createTag','ll.'+tag(key).name,{uuid:tag(key).uuid});
  await call(frame,'Editor','addTagExtends',tag('logo').uuid,tag('block').uuid);
  await page.reload({waitUntil:'domcontentloaded'});ready=await readyHost(context);frame=ready.frame;
  const workspace=await call(frame,'Editor','createPage','Logo procedure '+Date.now(),{},{createFirstBlock:false,redirect:false});
  const insert=async(parent,title,type)=>{const n=await call(frame,'Editor','insertBlock',entityUuid(parent),title,{sibling:false,end:true});await call(frame,'Editor','addBlockTag',entityUuid(n),tag(type).uuid);return n;};
  const title='![Mark](https://example.org/mark.svg)';
  const profile=await insert(workspace,'Lecture design','design-profile'),mark=await insert(profile,title,'block');
  const pub=await insert(workspace,'Logo publication','publication'),slide=await insert(pub,'Logo slide','slide'),inside=await insert(slide,'A block in a Slide','block');
  await call(frame,'App','pushState','page',{name:entityUuid(workspace)});await frame.evaluate(()=>window.logseq.hideMainUI());
  const controls=n=>page.locator(`.ls-block[blockid="${entityUuid(n)}"]`).first().locator(':scope > .ll-outline-controls');
  const pull=async uuid=>(await call(frame,'DB','datascriptQuery',`[:find (pull ?e [*]) :in $ :where [?e :block/uuid #uuid "${uuid}"]]`))[0][0];
  const choice=async(node,key)=>{const property=await call(frame,'Editor','getProperty',prop(key).apiKey),value=attr(await pull(entityUuid(node)),property.ident??attr(property,'db/ident'));
   if(value==null)return null;const ids=referenceIds(Array.isArray(value)?value:[value]);
   for(const c of prop(key).choices)if(ids.includes(entityId(await call(frame,'Editor','getBlock',c.uuid))))return c.key;return 'unknown';};
  const tags=async node=>referenceIds(attr(await pull(entityUuid(node)),'block/tags'));

  await showField(controls(inside),'block_type').catch(()=>{});
  const options=n=>fieldSelect(controls(n),'block_type').locator('option').evaluateAll(list=>list.map(o=>o.value));
  await expect.poll(()=>options(mark),{timeout:15_000}).toContain('logo');
  expect(await options(inside)).not.toContain('logo');expect(await options(inside)).toContain('group');
  console.log('NATIVE: Logo is offered under the Design profile and not inside a Slide');

  await fieldSelect(controls(mark),'block_type').selectOption('logo');
  const logo=entityId(await call(frame,'Editor','getTag',tag('logo').uuid));
  await expect.poll(()=>tags(mark),{timeout:15_000}).toContain(logo);
  expect(attr(await pull(entityUuid(mark)),'block/title')).toBe(title);
  for(const key of ['logo_use','logo_slides'])expect(await choice(mark,key)).toBeNull();
  await expect(controls(mark).locator('[data-ll-tab]')).toHaveText(['Logo']);
  console.log('NATIVE: choosing Logo stores the type only and keeps the image');

  for(const [key,value]of [['logo_use','title'],['logo_slides','dark']]){
   const option=async name=>(await showField(controls(mark),key)).locator(`[data-ll-option=${name}]`);
   await expect(await option('all')).toBeVisible();
   await (await option(value)).click();await expect.poll(()=>choice(mark,key),{timeout:15_000}).toBe(value);
   await (await option(value)).click();await expect.poll(()=>choice(mark,key),{timeout:15_000}).toBeNull();
  }
  console.log('NATIVE: Use for and Slides are stored, and picking the choice again removes them');
 },{name:'logo'});
});
