import {test,expect,chromium} from '@playwright/test';
import {root,writeJson} from '../runtime.mjs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {proofLogPath} from '../proof-logs.mjs';
test('M8 owned images, lightbox, real syntax highlighting and offline math SVG',async()=>{
 const directory=path.join(root,'output/migration-proofs/m803'),browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
  await page.goto(pathToFileURL(path.join(directory,'index.html')).href,{waitUntil:'networkidle'});await page.waitForFunction(()=>window.LecturerDeck?.isReady());
  await page.locator('img').evaluateAll(es=>Promise.all(es.map(e=>e.decode())));
  await page.evaluate(()=>LecturerDeck.nextFragment());
  const media=await page.locator('section.present img.pub-media').evaluateAll(es=>es.map(e=>({width:e.getBoundingClientRect().width,height:e.getBoundingClientRect().height,fit:getComputedStyle(e).objectFit,border:getComputedStyle(e).borderStyle,shadow:getComputedStyle(e).boxShadow,blend:getComputedStyle(e).mixBlendMode,alt:e.alt})));
  expect(media).toHaveLength(2);for(const image of media){expect(image.width).toBeGreaterThan(30);expect(image.fit).toBe('cover');expect(image.border).toBe('dashed');expect(image.shadow).not.toBe('none');expect(image.blend).toBe('multiply');}
  await page.locator('section.present .pub-lightbox').first().click();await expect(page.locator('dialog')).toBeVisible();expect(await page.locator('dialog img').getAttribute('alt')).toBe('First native image');await expect(page.locator('dialog button')).toHaveCount(0);
  const enlarged=await page.locator('dialog img').boundingBox();
  expect(Math.max(enlarged.width/1440,enlarged.height/1000)).toBeCloseTo(1,2);
  await page.locator('dialog img').click();await expect(page.locator('dialog')).toHaveCount(0);
  await page.waitForFunction(()=>[...document.querySelectorAll('.pub-fragment')].every(e=>e.getAnimations().every(a=>a.playState==='finished')));await page.screenshot({path:path.join(directory,'media.png')});
  await page.evaluate(()=>LecturerDeck.slide(1));
  // The highlighter loads after the first Slide; wait until it has coloured the code.
  await page.waitForFunction(()=>document.documentElement.classList.contains('pub-code-highlighted'),null,{timeout:10000});
  expect(await page.locator('section.present code.hljs').count()).toBe(6);
  const codeIds=await page.locator('section.present code[data-id]').evaluateAll(es=>es.map(e=>e.dataset.id));expect(new Set(codeIds).size).toBe(6);
  expect(await page.locator('section.present code.language-python .hljs-number').count()).toBeGreaterThan(0);
  for(const range of ['1-2','3-4','5-6'])expect(await page.locator('section.present [data-line-numbers="'+range+'"]').count()).toBe(2);
  expect(await page.locator('section.present .pub-code-no-numbers').count()).toBe(2);
  await page.evaluate(()=>LecturerDeck.nextFragment());await page.waitForFunction(()=>[...document.querySelectorAll('.pub-fragment')].every(e=>e.getAnimations().every(a=>a.playState==='finished')));await page.screenshot({path:path.join(directory,'code.png')});
  await page.evaluate(()=>LecturerDeck.slide(3));const math=await page.locator('section.present img.pub-math').evaluateAll(es=>es.map(e=>({loaded:e.complete&&e.naturalWidth>0,width:e.getBoundingClientRect().width,alt:e.alt})));
  expect(math).toHaveLength(2);expect(math.every(e=>e.loaded&&e.width>5)).toBe(true);await page.screenshot({path:path.join(directory,'math.png')});
  expect(errors).toEqual([]);expect(requests.every(u=>u.startsWith('file:')||u.startsWith('data:'))).toBe(true);
  await writeJson(proofLogPath(root,'M8-03/browser.json'),{status:'passed',browserVersion:browser.version(),media,math,errors,requests,checks:{twoPartsShareBlockSettings:true,frameDoesNotLoseAltOrLanguage:true,lightboxOpensAndCloses:true,realHighlighterAndIndependentSteps:true,sameOfflineMathSvgLoaded:true}});
 }finally{await browser.close();}
});
