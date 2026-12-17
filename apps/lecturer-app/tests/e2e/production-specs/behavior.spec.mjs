import {test,expect,chromium} from '@playwright/test';
import {root,writeJson} from '../runtime.mjs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {proofLogPath} from '../proof-logs.mjs';
test('M8 real Reveal: immediate children, explicit indices, sequences and zero timing',async()=>{
 const directory=path.join(root,'output/migration-proofs/m801'),browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
  await page.goto(pathToFileURL(path.join(directory,'index.html')).href,{waitUntil:'networkidle'});
  await page.waitForFunction(()=>window.LecturerDeck?.isReady());
  expect(await page.evaluate(()=>LecturerDeck.getTotalSlides())).toBe(7);
  const initial=await page.evaluate(()=>{
   const own=[...document.querySelectorAll('.pub-fragment')].find(e=>e.textContent==='OWN-FRAGMENT');
   const child=[...document.querySelectorAll('.pub-node')].find(e=>e.textContent==='IMMEDIATE-CHILD');
   return {ownHidden:getComputedStyle(own).visibility==='hidden',childVisible:getComputedStyle(child).visibility!=='hidden',index:own.dataset.fragmentIndex,childOutside:!own.contains(child)};
  });
  expect(initial).toEqual({ownHidden:true,childVisible:true,index:'0',childOutside:true});
  await page.evaluate(()=>LecturerDeck.nextFragment());
  await expect.poll(()=>page.evaluate(()=>[...document.querySelectorAll('.pub-fragment.visible')].filter(e=>e.textContent==='OWN-FRAGMENT').length)).toBe(1);
  await page.evaluate(()=>LecturerDeck.nextFragment());
  expect(await page.evaluate(()=>[...LecturerDeck.getCurrentSlide().querySelectorAll('.current-fragment')].map(e=>e.textContent))).toEqual(expect.arrayContaining(['NESTED-FRAGMENT','SAME-INDEX']));
  await page.waitForFunction(()=>[...document.querySelectorAll('.pub-fragment')].every(e=>e.getAnimations().every(a=>a.playState==='finished')));
  await page.screenshot({path:path.join(directory,'fragments.png')});
  await page.evaluate(()=>LecturerDeck.slide(1));
  expect(await page.locator('.present .pub-sequence-current').textContent()).toBe('OVERLAY-0');
  await page.evaluate(()=>LecturerDeck.nextFragment());expect(await page.locator('.present .pub-sequence-current').textContent()).toBe('OVERLAY-1');
  await page.evaluate(()=>LecturerDeck.nextFragment());expect(await page.locator('.present .pub-sequence-current').textContent()).toBe('OVERLAY-2');
  await page.waitForFunction(()=>[...document.querySelectorAll('.pub-overlay-cell')].every(e=>e.getAnimations().every(a=>a.playState==='finished')));
  await page.screenshot({path:path.join(directory,'overlay.png')});
  const sequenceIds=[];
  for(let i=2;i<=4;i++){
   await page.evaluate(i=>LecturerDeck.slide(i),i);
   expect(await page.locator('section.present .pub-content').textContent()).toContain('SEQUENCE-'+(i-2));
   sequenceIds.push(await page.locator('section.present').getAttribute('data-sequence-step'));
  }
  expect(new Set(sequenceIds).size).toBe(3);
  await page.evaluate(()=>LecturerDeck.slide(5));
  await expect.poll(()=>page.locator('.present .pub-sequence-current').textContent()).toBe('ZERO-2');
  const ids=await page.locator('[id]').evaluateAll(es=>es.map(e=>e.id));expect(new Set(ids).size).toBe(ids.length);
  expect(errors).toEqual([]);expect(requests.every(u=>u.startsWith('file:')||u.startsWith('data:'))).toBe(true);
  await writeJson(proofLogPath(root,'M8-01/browser.json'),{status:'passed',browserVersion:browser.version(),initial,sequenceIds,ids,errors,requests,checks:{actualRevealInitialized:true,immediateChildrenVisibleOutsideParentFragment:true,zeroBasedIndexAndSharedIndex:true,overlayMovesThroughAllThreeStates:true,slidesMoveSourcesWithoutDuplicateAnchors:true,zeroTimingRunsToCompletion:true,noRemoteResources:true}});
 }finally{await browser.close();}
});
