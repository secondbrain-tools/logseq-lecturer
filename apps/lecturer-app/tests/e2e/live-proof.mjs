import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {spawn,execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {chromium,expect} from '@playwright/test';
import {withHost,root,sha256,writeJson} from './runtime.mjs';
import {initializeGraph,readyHost,lecturerFrame,call,writeEvidence} from './host.mjs';
import {ensureTags,ensureProperty,fixtureUuid,readSchema,nativeValue} from './native-schema.mjs';
import {startNativeHttp} from './probe.mjs';
import {uuidOf,idOf} from './seed.mjs';
import {proofLogPath} from './proof-logs.mjs';
const exec=promisify(execFile);

export async function proveLivePreview() {
 const work=path.join(root,'output/migration-proofs/m006',String(Date.now())),evidence=proofLogPath(root,'M0-06');
 await fs.mkdir(work,{recursive:true});await fs.mkdir(evidence,{recursive:true});
 const configFile=path.join(work,'connection.json');let child,browser,preview,server,publicationUuid,textUuid,assetPath,graphUuid,configForEvidence,hostForEvidence,fields,schema,ready,images;
 const checks={},observations={};
 async function status(){return (await fetch(server+'/status')).json();}
 async function waitStatus(fn,timeout=30_000){await expect.poll(async()=>fn(await status()),{timeout,intervals:[100,200,400]}).toBe(true);return status();}
 async function control(value){await fetch(server+'/control',{method:'POST',body:JSON.stringify(value),headers:{'Content-Type':'application/json'}});}
 const frame=()=>preview.frameLocator('#publication');
 async function textIs(value){await expect(frame().locator('#native-text')).toHaveText(value,{timeout:30_000});}
 async function imageIs(r,g,b){await expect.poll(async()=>frame().locator('#native-image').evaluate(img=>{if(!img.complete||!img.naturalWidth)return null;const c=document.createElement('canvas');c.width=c.height=1;c.getContext('2d').drawImage(img,0,0,1,1);return [...c.getContext('2d').getImageData(0,0,1,1).data].slice(0,3);}).catch(()=>null),{timeout:30_000}).toEqual([r,g,b]);}
 async function store(bytes){return ready.frame.evaluate(async bytes=>window.logseq.Assets.makeSandboxStorage().setItem('m006-live.png',{type:'Buffer',data:bytes}),[...bytes]);}
 async function connect(context){
  ready=await initializeGraph(context);schema=await readSchema();fields={};
  for(const key of ['outputs','tone'])fields[key]=await ensureProperty(ready.frame,schema.properties.find(p=>p.key===key));
  const map=f=>Object.fromEntries(f.spec.choices.map(c=>[idOf(f.choices.find(n=>uuidOf(n)===c.uuid)),c.key]));
  assert.equal((await startNativeHttp(context)).connected,true);
  const config={api:context.config.api,graphUuid,publicationUuid,textUuid,assetPath,publicationTag:schema.tags.find(t=>t.key==='publication').uuid,
   outputsIdent:fields.outputs.property.ident,outputChoices:map(fields.outputs),toneIdent:fields.tone.property.ident,toneChoices:map(fields.tone)};
  const tmp=configFile+'.tmp';await fs.writeFile(tmp,JSON.stringify(config),{mode:0o600});await fs.rename(tmp,configFile);
  return ready;
 }
 async function switchGraph(context,name,create=false){
  await call(ready.frame,'App','setLeftSidebarVisible',true);const graph=await call(ready.frame,'App','getCurrentGraph');
  await context.page.getByText(path.basename(graph.path),{exact:true}).first().click();
  if(create){await context.page.getByText('Create db graph',{exact:true}).click();await context.page.getByPlaceholder('your graph name',{exact:true}).fill(name);await context.page.getByRole('button',{name:'Submit',exact:true}).click();}
  else await context.page.getByText(name,{exact:true}).last().click();
  await expect.poll(async()=>path.basename((await call(ready.frame,'App','getCurrentGraph'))?.path??''),{timeout:30_000}).toBe(name);
  ready=await readyHost(context);
 }
 try {
  await withHost(async context=>{
   ready=await readyHost(context);
   if(path.basename(ready.graph.path)==='Lecturer Migration Other')await switchGraph(context,context.config.graphName);
   ready=await initializeGraph(context);schema=await readSchema();const tags=await ensureTags(ready.frame,schema);graphUuid=ready.nativeGraphUuid;
   let publication=await call(ready.frame,'Editor','getPage','Lecturer M0-06 Live Preview');
   if(!publication)publication=await call(ready.frame,'Editor','createPage','Lecturer M0-06 Live Preview',{}, {createFirstBlock:false,redirect:false});
   publicationUuid=uuidOf(publication);await call(ready.frame,'Editor','addBlockTag',publicationUuid,uuidOf(tags.publication));
   textUuid=await fixtureUuid('m006.text');
   if(!await call(ready.frame,'Editor','getBlock',textUuid))await call(ready.frame,'Editor','insertBlock',publicationUuid,'Live text A',{sibling:false,end:true,customUUID:textUuid});
   else await call(ready.frame,'Editor','updateBlock',textUuid,'Live text A');
   await call(ready.frame,'Editor','addBlockTag',textUuid,uuidOf(tags.block));
   await exec(path.join(root,'.cache/migration-proof-venv/bin/python'),['-c','from PIL import Image; import sys; Image.new("RGBA",(1,1),(0,0,255,255)).save(sys.argv[1]); Image.new("RGBA",(1,1),(255,0,0,255)).save(sys.argv[2])',path.join(work,'blue.png'),path.join(work,'red.png')]);
   images={blue:await fs.readFile(path.join(work,'blue.png')),red:await fs.readFile(path.join(work,'red.png'))};assetPath=await store(images.blue);
   // Declare native publication policy and one typed property before the watcher starts.
   for(const key of ['outputs','tone']){const f=await ensureProperty(ready.frame,schema.properties.find(p=>p.key===key));await nativeValue(ready.frame,key==='outputs'?publicationUuid:textUuid,f,key==='outputs'?['presentation']:'info');}
   const primary=context.config.graphName,secondary='Lecturer Migration Other';
   const otherFile=path.join(context.config.homeDir,'logseq/graphs',secondary,'db.sqlite');let exists=true;try{await fs.access(otherFile);}catch{exists=false;}
   await switchGraph(context,secondary,!exists);
   try {
    const secondTags=await ensureTags(ready.frame,schema);let holder=await call(ready.frame,'Editor','getPage','Other graph collision fixture');
    if(!holder)holder=await call(ready.frame,'Editor','createPage','Other graph collision fixture',{}, {createFirstBlock:false,redirect:false});
    if(!await call(ready.frame,'Editor','getBlock',publicationUuid))await call(ready.frame,'Editor','insertBlock',uuidOf(holder),'WRONG GRAPH TWIN',{sibling:false,end:true,customUUID:publicationUuid});
    await call(ready.frame,'Editor','addBlockTag',publicationUuid,uuidOf(secondTags.publication));
    observations.otherGraphUuid=ready.nativeGraphUuid;assert.notEqual(ready.nativeGraphUuid,graphUuid);
   } finally {await switchGraph(context,primary);}
   await connect(context);configForEvidence=context.config;hostForEvidence=ready.host;
   child=spawn(path.join(root,'.cache/migration-proof-venv/bin/python'),[path.join(root,'scripts/verification/live_preview_proof.py'),configFile,path.join(work,'publication')],{cwd:root,stdio:['ignore','pipe','pipe']});
   let logs='';child.stderr.on('data',v=>{logs+=v.toString();});
   server=await new Promise((resolve,reject)=>{let output='';const timer=setTimeout(()=>reject(new Error('Preview server startup timeout: '+logs)),10_000);child.stdout.on('data',v=>{output+=v.toString();if(output.includes('\n')){clearTimeout(timer);try{resolve(JSON.parse(output.split('\n')[0]).url);}catch(e){reject(e);}}});child.once('exit',code=>{clearTimeout(timer);reject(new Error('Preview process exited '+code+': '+logs));});});
   browser=await chromium.launch({headless:true,executablePath:path.join(root,'.cache/playwright-browsers/chromium-1208/chrome-linux64/chrome'),args:['--no-sandbox']});
   preview=await browser.newPage({viewport:{width:1000,height:680}});const graphKey=sha256(Buffer.from('native-db\0'+graphUuid));
   await preview.goto(server+'/publications/'+graphKey+'/'+publicationUuid+'/');await textIs('Live text A');await imageIs(0,0,255);
   assert.equal((await fetch(server+'/publications/'+graphKey+'/00000000-0000-0000-0000-000000000000/current.json')).status,404);
   const initial=await status(),a=initial.current.generationId;observations.initial=initial.current;
   const pinned=path.join(work,'publication/generations',a),hashes=Object.fromEntries(await Promise.all((await fs.readdir(pinned)).map(async f=>[f,sha256(await fs.readFile(path.join(pinned,f)))])));
   await preview.screenshot({path:path.join(evidence,'generation-a.png')});
   await call(ready.frame,'Editor','updateBlock',textUuid,'Live text B');await textIs('Live text B');checks.nativeTextRegenerates=true;
   await nativeValue(ready.frame,textUuid,fields.tone,'warning');await expect(frame().locator('#native-text')).toHaveAttribute('data-tone','warning',{timeout:30_000});checks.nativePropertyRegenerates=true;
   await store(images.red);await imageIs(255,0,0);checks.sameAddressAssetRegenerates=true;
   await preview.screenshot({path:path.join(evidence,'generation-b.png')});
   for(const [f,h]of Object.entries(hashes))assert.equal(sha256(await fs.readFile(path.join(pinned,f))),h);checks.generationAResourcesStayImmutable=true;
   let before=(await status()).current;
   await control({failNext:true});await call(ready.frame,'Editor','updateBlock',textUuid,'Must not publish failed job');await waitStatus(s=>s.jobState==='failed');assert.equal((await status()).current.generationId,before.generationId);await textIs('Live text B');checks.failedJobKeepsCommittedPreview=true;
   await call(ready.frame,'Editor','updateBlock',textUuid,'Recovered text');await textIs('Recovered text');before=(await status()).current;
   let sequence=(await status()).sequence;await control({delayNext:1.5});await call(ready.frame,'Editor','updateBlock',textUuid,'Must not publish cancelled job');await waitStatus(s=>s.sequence>sequence&&s.jobState==='staging');await control({cancel:true});await waitStatus(s=>s.jobState==='cancelled');assert.equal((await status()).current.generationId,before.generationId);await textIs('Recovered text');checks.cancelledJobKeepsCommittedPreview=true;
   sequence=(await status()).sequence;await control({delayNext:1.5});await call(ready.frame,'Editor','updateBlock',textUuid,'Superseded text');const stale=await waitStatus(s=>s.sequence>sequence&&s.jobState==='staging');await call(ready.frame,'Editor','updateBlock',textUuid,'Fresh replacement text');await textIs('Fresh replacement text');assert.ok(!(await status()).events.some(e=>e.kind==='commit'&&e.sequence===stale.sequence));checks.supersededJobCannotCommit=true;
   before=(await status()).current;sequence=(await status()).sequence;await control({delayNext:8});await call(ready.frame,'Editor','updateBlock',textUuid,'Delayed before graph switch');const oldGraphJob=await waitStatus(s=>s.sequence>sequence&&s.jobState==='staging');
   await switchGraph(context,secondary);
   try {
    await waitStatus(s=>s.phase==='wrong-graph');await waitStatus(s=>s.events.some(e=>e.kind==='job-abort'&&e.sequence===oldGraphJob.sequence));assert.equal((await status()).current.generationId,before.generationId);await textIs('Fresh replacement text');checks.graphSwitchAndCollidingUuidCannotCommit=true;
   } finally {await switchGraph(context,primary);}
   await call(ready.frame,'Editor','updateBlock',textUuid,'After graph return');await textIs('After graph return');
   const oldFrame=ready.frame;await context.page.evaluate(async()=>{if(typeof window.LSPluginCore?.reload!=='function')throw new Error('Native plugin reload unavailable');await window.LSPluginCore.reload('logseq-lecturer');});
   ready.frame=await lecturerFrame(context.page);assert.notEqual(ready.frame,oldFrame);assert.equal(oldFrame.isDetached(),true);
   await call(ready.frame,'Editor','updateBlock',textUuid,'After extension reload');await textIs('After extension reload');checks.extensionReloadKeepsNativeHttpFlow=true;
   before=(await status()).current;await context.page.evaluate(()=>window.apis.doAction(['server/do','stop']));await waitStatus(s=>s.phase==='disconnected');assert.equal((await status()).current.generationId,before.generationId);
   await call(ready.frame,'Editor','updateBlock',textUuid,'Changed while disconnected');await textIs('After extension reload');assert.equal((await startNativeHttp(context)).connected,true);await textIs('Changed while disconnected');checks.disconnectReconnectRevalidatesAndRegenerates=true;
   observations.beforeHostRestart=(await status()).current;
  },{name:'native-live-first-session',server:true});
  await waitStatus(s=>s.phase==='disconnected');await textIs('Changed while disconnected');
  await withHost(async context=>{
   await connect(context);assert.equal(ready.nativeGraphUuid,graphUuid);await call(ready.frame,'Editor','updateBlock',textUuid,'After host restart');await textIs('After host restart');checks.alreadyOpenBrowserSurvivesHostRestart=true;
   await nativeValue(ready.frame,publicationUuid,fields.outputs,['none']);await waitStatus(s=>s.current?.targets.presentation.status==='disabled');await expect(preview.locator('#status')).toContainText('disabled');await expect(preview.locator('#publication')).toHaveAttribute('src','about:blank');checks.withdrawalReplacesOpenPreview=true;
   const tombstone=(await status()).current;await assert.rejects(fs.access(path.join(work,'publication/generations',tombstone.generationId,'index.html')),{code:'ENOENT'});
   await nativeValue(ready.frame,publicationUuid,fields.outputs,['presentation']);await textIs('After host restart');await imageIs(255,0,0);
   observations.final=await status();observations.browserVersion=browser.version();await preview.screenshot({path:path.join(evidence,'after-host-restart.png')});
   const proofInputs={};for(const file of ['tests/e2e/live-proof.mjs','tests/e2e/specs/feasibility.spec.mjs','scripts/verification/live_preview_proof.py'])proofInputs[file]=sha256(await fs.readFile(path.join(root,file)));
   await writeEvidence('M0-06',context.config,{status:'DONE',host:ready.host,proofInputs,checks,observations,work:path.relative(root,work),commands:['LOGSEQ_E2E_PROFILE=feasibility-m006 npm run test:feasibility -- --grep M0-06'],limitations:['Minimal native HTTP/polling prototype with one real publication; production integration and complete dependency closures remain M2/M10 tasks. Failure/cancellation/delay are explicit renderer fault injection; source data and lifecycle changes use the real host.']});
  },{name:'native-live-second-session',server:true});
  return {checks,observations};
 } catch(error){if(preview)await preview.screenshot({path:path.join(evidence,'failure.png')}).catch(()=>{});throw error;}
 finally {
  if(browser)await browser.close().catch(()=>{});
  if(child){child.kill('SIGTERM');await new Promise(resolve=>{if(child.exitCode!==null)return resolve();const timer=setTimeout(()=>{child.kill('SIGKILL');resolve();},3000);child.once('exit',()=>{clearTimeout(timer);resolve();});});}
  await fs.unlink(configFile).catch(()=>{});
 }
}
