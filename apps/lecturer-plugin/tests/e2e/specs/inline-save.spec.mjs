import {test,expect} from '@playwright/test';
import path from 'node:path';
import {withHost,outputRoot,writeJson} from '../runtime.mjs';
import {initializeGraph,readyHost,call} from '../host.mjs';
import {ensureLayoutSchema} from '../schema-fixture.mjs';
import {showField,choose,fieldSelect} from '../ribbon-ui.mjs';
import definition from '../../../config/schema.js';
import {resolveSchema,entityUuid,entityId,referenceIds,attr} from '../../../src/model.js';

test('Layout changes persist, unlock the selector, and support another edit without reloading',async()=>{
  await withHost(async context=>{
    const {page}=context;let ready=await initializeGraph(context),frame=ready.frame;
    console.log('Native DB and official SDK ready:',ready.host.version,ready.build.fingerprint);
    await frame.evaluate(()=>window.logseq.updateSettings({outlineMode:'edit',nativeAuthoring:false,enableStyles:true}));
    const schema=await resolveSchema(definition),tag=key=>schema.tags.find(t=>t.key===key),layout=schema.properties.find(p=>p.key==='slide_layout');
    console.log('Preparing minimal native layout schema');
    await ensureLayoutSchema(frame,schema);
    // Reload once after fixture preparation so the production inventory sees
    // the newly created definitions. No reload occurs during the save sequence.
    await page.reload({waitUntil:'domcontentloaded'});ready=await readyHost(context);frame=ready.frame;
    console.log('Native schema ready; testing the actual inline editor');
    const title='Extension E2E · Layout save';
    const publication=await call(frame,'Editor','getPage',title)||await call(frame,'Editor','createPage',title,{}, {createFirstBlock:false,redirect:false});
    await call(frame,'Editor','addBlockTag',entityUuid(publication),tag('publication').uuid);
    const slide=await call(frame,'Editor','insertBlock',entityUuid(publication),'Layout selector must recover after saving',{sibling:false,end:true});
    const uuid=entityUuid(slide);await call(frame,'Editor','addBlockTag',uuid,tag('slide').uuid);
    await call(frame,'App','pushState','page',{name:entityUuid(publication)});
    await frame.evaluate(()=>window.logseq.hideMainUI());
    const host=page.locator(`.ls-block[blockid="${uuid}"]`).first(),controls=host.locator(':scope > .ll-outline-controls'),selector=fieldSelect(controls,'slide_layout');
    // The Layout gallery on the Slide tab; its hidden canonical select carries the stored value and the save lock.
    await expect((await showField(controls,'slide_layout')).locator('[role=radiogroup]')).toBeVisible();
    await page.evaluate(uuid=>{
      window.__inlineSaveTrace=[];
      const host=document.querySelector(`.ls-block[blockid="${uuid}"]`);
      const sample=()=>{const select=host.querySelector('[data-ll-field="slide_layout"] select');__inlineSaveTrace.push({time:performance.now(),disabled:select?.disabled,value:select?.value,status:host.querySelector('.ll-status')?.textContent});};
      const observer=new MutationObserver(sample);observer.observe(host,{subtree:true,childList:true,attributes:true,attributeFilter:['disabled'],characterData:true});sample();
    },uuid);
    const observations=[];
    try{
      for(const value of ['columns','flow','rows','flow']){
        const started=Date.now();await choose(controls,'slide_layout',value);
        await expect(selector).toBeEnabled({timeout:15_000});
        await expect(selector).toHaveValue(value);
        await expect(host.locator('.ll-status.ll-error')).toHaveCount(0);
        const raw=await call(frame,'DB','datascriptQuery',`[:find (pull ?e [*]) :in $ :where [?e :block/uuid #uuid "${uuid}"]]`);
        const property=await call(frame,'Editor','getProperty',layout.apiKey);
        const choice=layout.choices.find(c=>c.key===value),stored=attr(raw[0][0],property.ident??attr(property,'db/ident'));
        const choiceNode=await call(frame,'Editor','getBlock',choice.uuid);
        expect(referenceIds(stored)).toContain(entityId(choiceNode));
        observations.push({value,elapsedMs:Date.now()-started});console.log('Native layout save:',observations.at(-1));
      }
      await page.screenshot({path:path.join(outputRoot,'inline-layout-save.png')});
    }finally{
      await writeJson(path.join(outputRoot,'inline-layout-save-result.json'),{host:ready.host,build:ready.build,slideUuid:uuid,observations,
        controls:await host.locator('.ll-outline-controls').innerText().catch(String),trace:await page.evaluate(()=>window.__inlineSaveTrace),
        diagnostics:await frame.locator('#report').innerText().catch(String)});
    }
  },{name:'inline-layout-save'});
});
