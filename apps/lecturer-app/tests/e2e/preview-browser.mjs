import {chromium} from '@playwright/test';
import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import {resolve} from 'node:path';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {proofLogPath} from './proof-logs.mjs';
const root=resolve('../..'),output=resolve(root,'output/migration-proofs/m1005-preview'),evidence=proofLogPath(root,'M10-05');
await mkdir(output,{recursive:true});await mkdir(evidence,{recursive:true});
const child=spawn(resolve(root,'.venv/bin/python'),[resolve(root,'scripts/verification/preview_fixture.py'),'--output',output],{cwd:root,stdio:['pipe','pipe','pipe']});
let stderr='';child.stderr.on('data',d=>stderr+=d);const queue=[],waiters=[];createInterface({input:child.stdout}).on('line',line=>{const data=JSON.parse(line);if(waiters.length)waiters.shift()(data);else queue.push(data)});
const receive=()=>Promise.race([queue.length?Promise.resolve(queue.shift()):new Promise(r=>waiters.push(r)),new Promise((_,r)=>setTimeout(()=>r(Error('IPC timeout '+stderr)),15000).unref())]);
const rpc=async(data)=>{child.stdin.write(JSON.stringify(data)+'\n');return receive()};
let browser;const checks={};
try{
 const ready=await receive();browser=await chromium.launch({headless:true});const context=await browser.newContext();const page=await context.newPage();let loads=0;
 page.on('framenavigated',f=>{if(f.parentFrame()&&f.url().includes('/g/')||f.url().includes('/r/'))loads++});
 const pair=async(marker)=>{await page.frameLocator('iframe').locator('h1').filter({hasText:marker}).waitFor();await page.waitForFunction(v=>document.querySelector('iframe').contentWindow.assetMarker===v,marker)};
 await page.goto(ready.url);await pair('A');const a=await rpc({op:'snapshot'});checks.initialA=true;
 await rpc({op:'publish',mode:'failed',version:'failed'});await page.waitForTimeout(1000);await pair('A');assert.equal(loads,1);checks.failedKeepsA=true;
 await rpc({op:'publish',mode:'cancelled',version:'cancelled'});await page.waitForTimeout(1000);await pair('A');assert.equal(loads,1);checks.cancelledKeepsA=true;
 const b=await rpc({op:'publish',version:'B'});await pair('B');assert.equal(loads,2);checks.committedB=true;
 const pinned=await rpc({op:'pin',generationId:b.generationId});const pin=await context.newPage();await pin.goto(pinned.url);await pin.frameLocator('iframe').locator('h1').filter({hasText:'B'}).waitFor();assert.equal(await pin.locator('#state').isVisible(),false);checks.pinnedDistinct=true;
 const style=tab=>tab.frameLocator('iframe').locator('h1').evaluate(node=>({
  revision:getComputedStyle(node).getPropertyValue('--revision'),
  url:node.ownerDocument.querySelector('link[rel=stylesheet]').href,
 }));
 const previous=await style(pin);
 assert.equal(previous.revision,'B');
 assert.deepEqual(await style(page),previous);
 await rpc({op:'publish',mode:'carry',version:'stale'});
 await page.getByText('Presentation is out of date',{exact:true}).waitFor();
 await pair('B');assert.equal(loads,2);checks.carriedNoReload=true;
 await context.setOffline(true);await rpc({op:'publish',version:'C'});await page.waitForTimeout(600);await context.setOffline(false);await pair('C');checks.reconnectReconciles=true;
 const updated=await style(page);
 assert.equal(updated.revision,'C');
 assert.notEqual(updated.url,previous.url);
 assert.deepEqual(await style(pin),previous);
 checks.stylesheetReconciled=true;
 await rpc({op:'publish',mode:'withdraw'});await page.locator('#empty:not([hidden])').waitFor();assert.equal(await page.locator('iframe').getAttribute('src'),'about:blank');assert.equal(await pin.frameLocator('iframe').locator('h1').innerText(),'B');checks.withdrawalAndPinned=true;
 await rpc({op:'publish',version:'D'});await pair('D');checks.reenable=true;
 const after=await rpc({op:'snapshot'});assert.deepEqual(after.generations[ready.generationId],a.generations[ready.generationId]);checks.generationAUnchanged=true;assert(after.leases>=3);checks.previewLeases=true;
 await page.screenshot({path:resolve(output,'live-D.png')});await pin.screenshot({path:resolve(output,'pinned-B.png')});
 await writeFile(resolve(evidence,'browser.json'),JSON.stringify({status:'passed',browser:browser.version(),checks,loads,initialGeneration:ready.generationId,finalGenerations:after.generations,errors:after.errors},null,2)+'\n');
 console.log(JSON.stringify({status:'passed',checks}));
}catch(error){await writeFile(resolve(evidence,'browser-failure.json'),JSON.stringify({error:String(error),stderr},null,2));throw error}
finally{if(browser)await browser.close();try{await rpc({op:'close'})}finally{child.stdin.end();const timer=setTimeout(()=>child.kill('SIGTERM'),3000);timer.unref();if(child.exitCode===null)await new Promise(r=>child.once('exit',r));clearTimeout(timer)}}
