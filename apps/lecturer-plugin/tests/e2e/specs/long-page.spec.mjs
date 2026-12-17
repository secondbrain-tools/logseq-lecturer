/** A long Lecture page in the real host (change speed-up-the-plugin, todo.md P6 and P7).
 * The styles read only the attributes they decode, and that read returns the same Lecturer
 * values as a read of every attribute. The time until the visible blocks show their Lecturer
 * controls is measured when the page is loaded and when it is opened again. Of the blocks that
 * Logseq keeps in the document outside the window (P8), every one whose content is rendered must
 * have its controls. */
import {test,expect} from '@playwright/test';
import path from 'node:path';
import {withHost,outputRoot,writeJson} from '../runtime.mjs';
import {initializeGraph,readyHost,call} from '../host.mjs';
import {ensureRibbonSchema} from '../schema-fixture.mjs';
import definition from '../../../config/schema.js';
import {resolveSchema,entityId,entityUuid,uuidV5,attr,referenceIds} from '../../../src/model.js';
const namespace='6ba7b811-9dad-11d1-80b4-00c04fd430c8';
const SLIDES=50,CHILDREN=13;
// The limits of the measurement; todo.md P6 observed 27 s, 14 s and more than 60 s on a page of 695 blocks.
const LOADED_MS=20_000,REOPENED_MS=10_000;

test('a long page: the narrow style read and the time until the controls appear',async()=>{
  test.setTimeout(2_400_000);
  await withHost(async context=>{
    const {page}=context;let ready=await initializeGraph(context),frame=ready.frame;
    await frame.evaluate(()=>window.logseq.updateSettings({outlineMode:'minimal',nativeAuthoring:false,enableStyles:false,showLabels:true}));
    const schema=await resolveSchema(definition);await ensureRibbonSchema(frame,schema);
    for(const spec of schema.tags)if(!await call(frame,'Editor','getTag',spec.uuid))await call(frame,'Editor','createTag','ll.'+spec.name,{uuid:spec.uuid});
    for(const spec of schema.properties)if(!await call(frame,'Editor','getProperty',spec.apiKey))
      await call(frame,'Editor','upsertProperty',spec.apiKey,{type:spec.type,cardinality:spec.cardinality,hide:false},{name:spec.apiKey});
    const tag=key=>schema.tags.find(t=>t.key===key).uuid,field=key=>schema.properties.find(p=>p.key===key);
    const layouts=field('slide_layout').choices,visibility=field('visibility').choices;
    const choiceId=async uuid=>entityId(await call(frame,'Editor','getBlock',uuid));
    const title='Extension E2E · Long page';
    const publication=await call(frame,'Editor','getPage',title)||await call(frame,'Editor','createPage',title,{},{createFirstBlock:false,redirect:false});
    await call(frame,'Editor','addBlockTag',entityUuid(publication),tag('publication'));
    const uuids=[];
    for(let i=0;i<SLIDES;i++){
      const slide=await uuidV5('extension-long-page:slide:'+i,namespace);uuids.push(slide);
      if(!await call(frame,'Editor','getBlock',slide)){
        await call(frame,'Editor','insertBlock',entityUuid(publication),'Long page slide '+(i+1),{sibling:false,end:true,customUUID:slide});
        await call(frame,'Editor','addBlockTag',slide,tag('slide'));
        await call(frame,'Editor','upsertBlockProperty',slide,field('slide_layout').apiKey,await choiceId(layouts[i%layouts.length].uuid),{reset:true,entityId:true});
      }
      for(let j=0;j<CHILDREN;j++){
        const child=await uuidV5('extension-long-page:child:'+i+':'+j,namespace);uuids.push(child);
        if(!await call(frame,'Editor','getBlock',child)){
          await call(frame,'Editor','insertBlock',slide,`Block ${i+1}.${j+1} with a sentence of text, so that the page is as long as the tour of the Demo graph.`,{sibling:false,end:true,customUUID:child});
          await call(frame,'Editor','addBlockTag',child,tag('block'));
          if(j%3===0)await call(frame,'Editor','upsertBlockProperty',child,field('visibility').apiKey,await choiceId(visibility[j%visibility.length].uuid),{reset:true,entityId:true});
        }
      }
      if(i%10===9)console.log('Long page ready:',i+1,'of',SLIDES,'slides');
    }

    // P7: the narrow read returns the same Lecturer values as a read of every attribute.
    const tagIds=[];for(const key of ['slide','block'])tagIds.push(entityId(await call(frame,'Editor','getTag',tag(key))));
    const idents=[];for(const spec of schema.properties){const p=await call(frame,'Editor','getProperty',spec.apiKey);if(p?.ident??p?.['db/ident'])idents.push(String(p.ident??p['db/ident']).replace(/^:/,''));}
    expect(idents.length).toBe(schema.properties.length);
    const where=':in $ [?tag ...] :where [?b :block/tags ?tag]]',input='['+tagIds.join(' ')+']';
    const full=await call(frame,'DB','datascriptQuery','[:find (pull ?b [*]) '+where,input);
    const narrow=await call(frame,'DB','datascriptQuery','[:find (pull ?b [:db/id :block/uuid :block/tags '+idents.map(i=>':'+i).join(' ')+']) '+where,input);
    const view=rows=>new Map(rows.map(([n])=>[entityUuid(n),{tags:referenceIds(attr(n,'block/tags')).sort(),values:Object.fromEntries(idents.map(i=>[i,JSON.stringify(attr(n,i)??null)]))}]));
    const fullView=view(full),narrowView=view(narrow);
    expect(narrowView.size).toBe(fullView.size);expect(narrowView.size).toBeGreaterThanOrEqual(uuids.length);
    for(const [uuid,item] of fullView)expect(narrowView.get(uuid),uuid).toEqual(item);
    const bytes={full:JSON.stringify(full).length,narrow:JSON.stringify(narrow).length};
    expect(bytes.narrow).toBeLessThan(bytes.full);

    // P6: time until every visible block of the page shows its Lecturer controls.
    await page.addInitScript(({uuids})=>{
      if(window.top!==window)return;
      const known=new Set(uuids);
      window.__lecturerVisible=()=>{
        let visible=0,controlled=0;
        for(const host of document.querySelectorAll('.ls-block[blockid]')){
          if(!known.has(host.getAttribute('blockid')))continue;
          const rect=host.getBoundingClientRect();if(rect.bottom<=0||rect.top>=innerHeight||rect.width<=0)continue;
          visible++;const root=[...host.children].find(n=>n.classList.contains('ll-outline-controls'));
          if(root?.querySelector('.ll-mode-button'))controlled++;
        }
        return {visible,controlled};
      };
    },{uuids});
    await call(frame,'App','pushState','page',{name:entityUuid(publication)});
    // The fixture is built with styles and controls off, so that each write does not refresh them.
    await frame.evaluate(()=>{window.logseq.updateSettings({outlineMode:'auto',enableStyles:true,nativeAuthoring:true});window.logseq.hideMainUI();});
    const allControlled=async()=>{
      const start=Date.now();
      await page.waitForFunction(()=>{const s=window.__lecturerVisible?.();return s&&s.visible>0&&s.controlled===s.visible;},undefined,{timeout:90_000,polling:200});
      return Date.now()-start;
    };
    const loadStart=Date.now();await page.reload({waitUntil:'domcontentloaded'});ready=await readyHost(context);frame=ready.frame;
    await frame.evaluate(()=>window.logseq.hideMainUI());
    const loadedMs=Date.now()-loadStart+await allControlled();
    const other=await call(frame,'Editor','getPage','Extension E2E · Other page')||await call(frame,'Editor','createPage','Extension E2E · Other page',{},{createFirstBlock:true,redirect:false});
    await call(frame,'App','pushState','page',{name:entityUuid(other)});await page.waitForTimeout(2_000);
    await call(frame,'App','pushState','page',{name:entityUuid(publication)});
    const reopenedMs=await allControlled();
    // P8: the blocks of the page that Logseq keeps in the document outside the window. A block
    // whose content Logseq has rendered has its controls; the others are Logseq's placeholders.
    await page.waitForTimeout(10_000);
    const outside=await page.evaluate(({uuids})=>{
      const known=new Set(uuids),counts={inDocument:0,outside:0,outsideRendered:0,outsideControlled:0,renderedWithoutControls:[],placeholderClasses:{}};
      for(const host of document.querySelectorAll('.ls-block[blockid]')){
        if(!known.has(host.getAttribute('blockid')))continue;counts.inDocument++;
        const rect=host.getBoundingClientRect();if(!(rect.bottom<=0||rect.top>=innerHeight||rect.width<=0))continue;
        counts.outside++;
        const rendered=!!host.querySelector(':scope .block-content'),controlled=!![...host.children].find(n=>n.classList.contains('ll-outline-controls'))?.querySelector('.ll-mode-button');
        if(rendered)counts.outsideRendered++;if(controlled)counts.outsideControlled++;
        if(rendered&&!controlled)counts.renderedWithoutControls.push(host.getAttribute('blockid'));
        if(!rendered){const key=[...host.querySelectorAll('*')].slice(0,4).map(n=>n.className&&String(n.className).split(' ')[0]).join('>');counts.placeholderClasses[key]=(counts.placeholderClasses[key]??0)+1;}
      }
      return counts;
    },{uuids});
    const result={host:ready.host,build:ready.build,fixture:{slides:SLIDES,childrenPerSlide:CHILDREN,blocks:uuids.length,fields:idents.length},
      styleRead:{blocks:narrowView.size,bytes},controls:{loadedMs,reopenedMs,limits:{loadedMs:LOADED_MS,reopenedMs:REOPENED_MS}},outsideWindow:outside};
    console.log('LONG PAGE',JSON.stringify(result));
    await page.screenshot({path:path.join(outputRoot,'long-page.png')});
    await writeJson(path.join(outputRoot,'long-page-result.json'),result);
    expect(loadedMs).toBeLessThanOrEqual(LOADED_MS);
    expect(reopenedMs).toBeLessThanOrEqual(REOPENED_MS);
    expect(outside.outside).toBeGreaterThan(0);
    expect(outside.renderedWithoutControls).toEqual([]);
  },{name:'long-page'});
});
