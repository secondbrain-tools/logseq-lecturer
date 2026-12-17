import {seedBehavior} from '../behavior-native-seed.mjs';
import {test,expect,chromium} from '@playwright/test';
import {withHost,root,writeJson} from '../runtime.mjs';
import {initializeGraph,call} from '../host.mjs';
import {readSchema,ensureTags,ensureProperty,fixtureUuid,nativeValue} from '../native-schema.mjs';
import {uuidOf} from '../seed.mjs';
import {startNativeHttp} from '../probe.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import {proofLogPath} from '../proof-logs.mjs';

test('M8 actual native publication combines behavior, media and immutable runtime sessions',async()=>{
 test.setTimeout(600_000);
 await withHost(async context=>{
  const {ready,roles}=await seedBehavior(context);
  expect((await startNativeHttp(context)).connected).toBe(true);
  const child=spawn(path.join(root,'.venv/bin/python'),[path.join(root,'scripts/verification/production_behavior_probe.py')],{cwd:root,stdio:['pipe','pipe','pipe']});
  let stderr='',pending=[],closed=false;child.stderr.on('data',b=>stderr+=b);const lines=createInterface({input:child.stdout});
  lines.on('line',line=>{try{const data=JSON.parse(line);const next=pending.shift();if(next)next.resolve(data);}catch(e){const next=pending.shift();if(next)next.reject(e);}});
  child.on('close',code=>{closed=true;for(const p of pending.splice(0))p.reject(Error('Native behavior probe exited '+code+': '+stderr));});
  const next=()=>new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Native behavior probe timed out: '+stderr)),240_000);pending.push({resolve:value=>{clearTimeout(timer);resolve(value);},reject:e=>{clearTimeout(timer);reject(e);}});});
  const initial=next();child.stdin.write(JSON.stringify({api:context.config.api,graphUuid:ready.nativeGraphUuid,publicationUuid:roles.publication,roles,inputFingerprint:context.config.inputFingerprint})+'\n');
  const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
  try{
   const result=await initial;expect(result.status).toBe('ready');
   const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(result.url,{waitUntil:'networkidle'});await page.waitForFunction(()=>window.LecturerDeck?.isReady()&&document.documentElement.dataset.lecturerSession==='ready');
   const parent=page.locator('#'+result.anchors[roles.parent]),immediate=page.locator('#'+result.anchors[roles.immediate]);
   expect(await immediate.evaluate(e=>getComputedStyle(e).visibility)).toBe('visible');
   expect(await parent.locator('.pub-body').first().textContent()).toContain('NATIVE OWN FRAGMENT');
   await page.evaluate(()=>LecturerDeck.nextFragment());await page.evaluate(()=>LecturerDeck.nextFragment());
   await page.waitForFunction(()=>[...document.querySelectorAll('.pub-fragment')].every(e=>e.getAnimations().every(a=>a.playState==='finished')));
   expect(await page.locator('section.present').getAttribute('data-auto-animate')).not.toBeNull();
   expect(await page.locator('section.present code.hljs').count()).toBe(2);await page.screenshot({path:path.join(root,'output/migration-proofs/m807/native-combined.png')});
   await page.evaluate(()=>LecturerDeck.slide(1));await page.evaluate(()=>LecturerDeck.nextFragment());await page.evaluate(()=>LecturerDeck.nextFragment());
   await expect.poll(()=>page.locator('.pub-diagram-layer.fragment').evaluate(e=>e.classList.contains('visible'))).toBe(true);
   await page.waitForFunction(()=>[...document.querySelectorAll('.pub-diagram-layer')].every(e=>e.getAnimations().every(a=>a.playState==='finished')));await page.screenshot({path:path.join(root,'output/migration-proofs/m807/native-layers.png')});
   await page.evaluate(()=>LecturerDeck.slide(4));await expect.poll(()=>page.locator('section.present .pub-sequence-current').textContent()).toContain('NATIVE SEQUENCE ONE');
   await page.evaluate(()=>LecturerDeck.slide(5));await expect.poll(()=>page.locator('.pub-browser-frame').getAttribute('src')).toContain('http://127.0.0.1:');
   await expect(page.frameLocator('.pub-browser-frame').locator('body')).toHaveText('APP FIXTURE');expect(await page.evaluate(()=>window.M8_BAD)).toBeUndefined();
   const reconnect=await page.evaluate(()=>LecturerSession.refresh());expect(reconnect.generationId).toBe(result.generationId);
   await page.screenshot({path:path.join(root,'output/migration-proofs/m807/native-browser.png')});
   const toolPromise=next();child.stdin.write('{"op":"tool"}\n');const tool=await toolPromise;expect(tool.generationUnchanged).toBe(true);
   const ids=await page.locator('[id]').evaluateAll(es=>es.map(e=>e.id));expect(new Set(ids).size).toBe(ids.length);expect(errors).toEqual([]);
   await writeJson(proofLogPath(root,'M8-07/browser.json'),{status:'passed',host:ready.host,browserVersion:browser.version(),result,tool,ids,errors,checks:{nativeImmediateChildren:true,explicitFragmentIndices:true,autoAnimateAndCodeSteps:true,actualNativeDiagramLayers:true,zeroTimingSequence:true,browserSessionAndProjectAsData:true,reconnectSameGeneration:true,toolDoesNotMutateGeneration:true,uniqueAnchors:true}});
   const finish=next();child.stdin.write('{"op":"finish"}\n');expect((await finish).status).toBe('passed');
  }finally{
   await browser.close();lines.close();child.stdin.end();
   if(!closed){child.kill('SIGTERM');const kill=setTimeout(()=>child.kill('SIGKILL'),3000);await new Promise(resolve=>child.once('close',resolve));clearTimeout(kill);}
  }
 },{name:'production-behavior',server:true});
});
