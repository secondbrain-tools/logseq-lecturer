import {test,expect,chromium} from '@playwright/test';
import {root,writeJson} from '../runtime.mjs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {proofLogPath} from '../proof-logs.mjs';
test('M8 actual Draw.io layers, outer fragment, viewport and video loop',async()=>{
 const directory=path.join(root,'output/migration-proofs/m804'),browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(path.join(directory,'index.html')).href,{waitUntil:'networkidle'});await page.waitForFunction(()=>window.LecturerDeck?.isReady());
  expect(await page.locator('.pub-diagram-layer').count()).toBe(2);
  expect(await page.locator('.pub-diagram-layer.fragment').count()).toBe(1);
  await page.evaluate(()=>LecturerDeck.nextFragment());
  await page.waitForFunction(()=>[...document.querySelectorAll('.pub-fragment')].every(e=>e.getAnimations().every(a=>a.playState==='finished')));
  await expect.poll(()=>page.locator('.pub-diagram>svg').getAttribute('viewBox')).not.toBe('0 0 392 222');
  const before=await page.locator('.pub-diagram>svg').getAttribute('viewBox');
  expect(await page.locator('.pub-diagram-layer.fragment').evaluate(e=>getComputedStyle(e).visibility)).toBe('hidden');await page.screenshot({path:path.join(directory,'first-layer.png')});
  await page.evaluate(()=>LecturerDeck.nextFragment());
  await expect.poll(()=>page.locator('.pub-diagram>svg').getAttribute('viewBox')).not.toBe(before);
  await page.waitForFunction(()=>[...document.querySelectorAll('.pub-diagram-layer.fragment')].every(e=>e.getAnimations().every(a=>a.playState==='finished')));
  const after=await page.locator('.pub-diagram>svg').getAttribute('viewBox');expect(Number(after.split(' ')[2])).toBeGreaterThan(Number(before.split(' ')[2]));
  const layerIds=await page.locator('.pub-diagram-layer').evaluateAll(es=>es.map(e=>e.dataset.id));expect(new Set(layerIds).size).toBe(2);
  const bounds=await page.locator('.pub-diagram').boundingBox(),footer=await page.locator('section.present .pub-slide-footer').boundingBox();expect(bounds.y+bounds.height).toBeLessThanOrEqual(footer.y);
  await page.screenshot({path:path.join(directory,'all-layers.png')});
  await page.evaluate(()=>LecturerDeck.slide(1));const video=page.locator('section.present video');await expect(video).toHaveJSProperty('loop',true);await expect(video).toHaveJSProperty('controls',true);
  await expect.poll(()=>video.evaluate(e=>e.readyState)).toBeGreaterThanOrEqual(1);
  await video.evaluate(e=>{e.muted=true;return e.play();});await expect.poll(()=>video.evaluate(e=>e.currentTime),{intervals:[50,100,200]}).toBeGreaterThan(.03);await video.evaluate(e=>e.pause());
  const size=await video.evaluate(e=>({width:e.getBoundingClientRect().width,duration:e.duration,decodedWidth:e.videoWidth,played:e.currentTime>0}));expect(size.width).toBeGreaterThan(100);expect(size.duration).toBeGreaterThan(0);expect(size.decodedWidth).toBeGreaterThan(0);
  expect(errors).toEqual([]);
  await writeJson(proofLogPath(root,'M8-04/browser.json'),{status:'passed',browserVersion:browser.version(),before,after,layerIds,video:size,errors,checks:{realConvertedLayers:true,outerFragmentThenLayerStep:true,visibleUnionChangesViewport:true,zeroDurationAndNativePaddingScaleApplied:true,videoMetadataAndLoop:true}});
 }finally{await browser.close();}
});
