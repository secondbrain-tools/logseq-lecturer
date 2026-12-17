import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {spawn,execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {expect} from '@playwright/test';
import {withHost,root,writeJson,sha256} from './runtime.mjs';
import {initializeGraph,readyHost,lecturerFrame,call} from './host.mjs';
import {seedFixtureGraph} from './fixture-graph.mjs';
import {fixtureUuid,ensureProperty,readSchema,nativeValue,ensureTags} from './native-schema.mjs';
import {captureTypstSources} from './typst-source-proof.mjs';
import {startNativeHttp} from './probe.mjs';
import {uuidOf,idOf} from './seed.mjs';
import {proofLogPath} from './proof-logs.mjs';
const exec=promisify(execFile);
export async function productionDataLifecycle(){
 const proofFiles=['scripts/verification/production_data_server.py','tests/e2e/data-lifecycle.mjs','app/logseq/gateway.py','app/logseq/repository.py','app/logseq/snapshot.py','app/logseq/assets.py','app/logseq/selection.py','app/logseq/decoding.py','app/authoring/sources.py','app/authoring/lexing.py'];
 const startingHashes={};for(const file of proofFiles)startingHashes[file]=sha256(await fs.readFile(path.join(root,file)));
 const work=path.join(root,'output/migration-proofs/m207',String(Date.now()));await fs.mkdir(work,{recursive:true});const connection=path.join(work,'connection.json');let child,url,ready,graphUuid,publicationUuid,textUuid,sourceUuid,profileUuid,schema,fields,apiRevision=0;const checks={},observations={};
 const status=async()=>JSON.parse(await(await fetch(url+'/status')).text());
 async function wait(fn,timeout=45000){await expect.poll(async()=>fn(await status()),{timeout,intervals:[150,300,600]}).toBe(true);return status();}
 async function control(data){await fetch(url+'/control',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});}
 async function connect(context){ready=await initializeGraph(context);assert.equal((await startNativeHttp(context)).connected,true);const temporary=connection+'.tmp';await fs.writeFile(temporary,JSON.stringify({api:context.config.api,graphUuid,publicationUuid,textUuid,revision:++apiRevision}),{mode:0o600});await fs.rename(temporary,connection);}
 async function switchGraph(context,name,create=false){
  await call(ready.frame,'App','setLeftSidebarVisible',true);const graph=await call(ready.frame,'App','getCurrentGraph');await context.page.getByText(path.basename(graph.path),{exact:true}).first().click();
  if(create){await context.page.getByText('Create db graph',{exact:true}).click();await context.page.getByPlaceholder('your graph name',{exact:true}).fill(name);await context.page.getByRole('button',{name:'Submit',exact:true}).click();}
  else await context.page.getByText(name,{exact:true}).last().click();
  await expect.poll(async()=>path.basename((await call(ready.frame,'App','getCurrentGraph'))?.path??''),{timeout:30000}).toBe(name);ready=await readyHost(context);
 }
 try{
  await withHost(async context=>{
   ready=await readyHost(context);if(path.basename(ready.graph.path)==='Publisher Production Other')await switchGraph(context,context.config.graphName);ready=await initializeGraph(context);const graph=await seedFixtureGraph(ready.frame);schema=await readSchema();fields={};for(const key of ['tone','default_block_view','source_publisher'])fields[key]=await ensureProperty(ready.frame,schema.properties.find(p=>p.key===key));
   const sources=JSON.parse(await fs.readFile(await captureTypstSources(context),'utf8'));sourceUuid=sources.normalized[0].uuid;profileUuid=graph.roles.profile;graphUuid=ready.nativeGraphUuid;publicationUuid=await fixtureUuid('m207.publication');textUuid=await fixtureUuid('m207.text');
   if(!await call(ready.frame,'Editor','getBlock',publicationUuid))await call(ready.frame,'Editor','insertBlock',graph.roles.carrier,'Production lifecycle publication',{sibling:false,end:true,customUUID:publicationUuid});await call(ready.frame,'Editor','addBlockTag',publicationUuid,uuidOf(graph.tags.publication));await nativeValue(ready.frame,publicationUuid,graph.fields.design_profile,idOf(await call(ready.frame,'Editor','getPage',profileUuid)));
   if(!await call(ready.frame,'Editor','getBlock',textUuid))await call(ready.frame,'Editor','insertBlock',publicationUuid,'Text A',{sibling:false,end:true,customUUID:textUuid});else await call(ready.frame,'Editor','updateBlock',textUuid,'Text A');await nativeValue(ready.frame,textUuid,fields.tone,'info');
   const sourceRef=await fixtureUuid('m207.source');if(!await call(ready.frame,'Editor','getBlock',sourceRef))await call(ready.frame,'Editor','insertBlock',publicationUuid,'Cite [['+sourceUuid+']]',{sibling:false,end:true,customUUID:sourceRef});
   const blueFile=path.join(work,'blue.png'),redFile=path.join(work,'red.png');await exec(path.join(root,'.venv/bin/python'),['-c','from PIL import Image;import sys;Image.new("RGBA",(1,1),(0,0,255,255)).save(sys.argv[1]);Image.new("RGBA",(1,1),(255,0,0,255)).save(sys.argv[2])',blueFile,redFile]);const blue=await fs.readFile(blueFile),red=await fs.readFile(redFile);
   async function store(bytes){return ready.frame.evaluate(async bytes=>window.logseq.Assets.makeSandboxStorage().setItem('m207-live.png',{type:'Buffer',data:bytes}),[...bytes]);}
   const stored=await store(blue),assetNode=await fixtureUuid('m207.asset'),assetText='![Image](../'+path.relative(ready.graph.path,stored).split(path.sep).join('/')+')';if(!await call(ready.frame,'Editor','getBlock',assetNode))await call(ready.frame,'Editor','insertBlock',publicationUuid,assetText,{sibling:false,end:true,customUUID:assetNode});else await call(ready.frame,'Editor','updateBlock',assetNode,assetText);
   await connect(context);child=spawn(path.join(root,'.venv/bin/python'),[path.join(root,'scripts/verification/production_data_server.py'),connection],{cwd:root,stdio:['ignore','pipe','pipe']});let output='',error='';child.stderr.on('data',v=>error+=v);url=await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Production monitor start timeout: '+error)),15000);child.stdout.on('data',v=>{output+=v;if(output.includes('\n')){clearTimeout(timer);try{resolve(JSON.parse(output.split('\n')[0]).url);}catch(e){reject(e);}}});child.on('exit',code=>{clearTimeout(timer);reject(Error('Production monitor exited '+code+': '+error));});});
   let state=await wait(s=>s.phase==='ready'&&s.current?.text==='Text A');observations.initial=state.current;
   await call(ready.frame,'Editor','updateBlock',textUuid,'Text B');await wait(s=>s.current?.text==='Text B');checks.nativeTextChange=true;
   await nativeValue(ready.frame,textUuid,fields.tone,'warning');await wait(s=>s.current?.tone.value==='warning');checks.nativePropertyChange=true;
   await nativeValue(ready.frame,sourceUuid,fields.source_publisher,'Changed production publisher');await wait(s=>Object.values(s.current?.sources??{}).some(r=>r.publisher==='Changed production publisher'));checks.nativeSourceChange=true;
   await nativeValue(ready.frame,profileUuid,fields.default_block_view,'hero');await wait(s=>s.current?.profile.value==='hero');checks.nativeProfileChange=true;
   await store(red);await wait(s=>Object.values(s.current?.assets??{}).includes(sha256(red)));checks.sameAddressAssetChange=true;
   const added=await fixtureUuid('m207.discovered');if(!await call(ready.frame,'Editor','getBlock',added))await call(ready.frame,'Editor','insertBlock',graph.roles.carrier,'Background discovered publication',{sibling:false,end:true,customUUID:added});await call(ready.frame,'Editor','addBlockTag',added,uuidOf(graph.tags.publication));await wait(s=>s.current?.publications.includes(graphUuid+'/'+added));checks.backgroundDiscovery=true;
   await control({hold:true});await wait(s=>s.phase==='held');const beforeCancel=(await status()).current.fingerprint;await call(ready.frame,'Editor','updateBlock',textUuid,'Cancelled source read');await control({cancel:true});await wait(s=>s.events.some(e=>e.kind==='reject'&&e.code==='NATIVE_CANCELLED'));assert.equal((await status()).current.fingerprint,beforeCancel);checks.cancelledCaptureCannotPublish=true;await control({hold:false});await wait(s=>s.current?.text==='Cancelled source read');
   const primary=context.config.graphName,secondary='Lecturer Production Other';let exists=true;try{await fs.access(path.join(context.config.homeDir,'logseq/graphs',secondary,'db.sqlite'));}catch{exists=false;}
   const beforeGraph=(await status()).current.fingerprint;await switchGraph(context,secondary,!exists);
   try{const tags=await ensureTags(ready.frame,schema);let holder=await call(ready.frame,'Editor','getPage','Production collision holder');if(!holder)holder=await call(ready.frame,'Editor','createPage','Production collision holder',{}, {createFirstBlock:false,redirect:false});if(!await call(ready.frame,'Editor','getBlock',publicationUuid))await call(ready.frame,'Editor','insertBlock',uuidOf(holder),'WRONG GRAPH COLLISION',{sibling:false,end:true,customUUID:publicationUuid});await call(ready.frame,'Editor','addBlockTag',publicationUuid,uuidOf(tags.publication));await wait(s=>s.phase==='wrong-graph');assert.equal((await status()).current.fingerprint,beforeGraph);observations.otherGraphUuid=ready.nativeGraphUuid;checks.graphSwitchAndCollidingUuidRejected=true;}finally{await switchGraph(context,primary);}
   await wait(s=>s.phase==='ready');const prior=ready.frame;await control({invalidate:true});await context.page.evaluate(async()=>window.LSPluginCore.reload('logseq-lecturer'));ready.frame=await lecturerFrame(context.page);assert.notEqual(ready.frame,prior);await call(ready.frame,'Editor','updateBlock',textUuid,'After extension reload');await wait(s=>s.current?.text==='After extension reload');checks.extensionReloadFreshEpoch=true;
   await context.page.evaluate(()=>window.apis.doAction(['server/do','stop']));await wait(s=>s.phase==='disconnected');await call(ready.frame,'Editor','updateBlock',textUuid,'During HTTP disconnect');await startNativeHttp(context);await wait(s=>s.current?.text==='During HTTP disconnect');checks.httpReconnectRevalidates=true;observations.beforeRestart=(await status()).current;
  },{name:'production-data-lifecycle-first',server:true});
  await wait(s=>s.phase==='disconnected');
  await withHost(async context=>{await connect(context);assert.equal(ready.nativeGraphUuid,graphUuid);await call(ready.frame,'Editor','updateBlock',textUuid,'After actual host restart');await wait(s=>s.current?.text==='After actual host restart');checks.actualHostRestartAndNewEndpoint=true;observations.final=(await status());}, {name:'production-data-lifecycle-second',server:true});
  const sourceHashes={};for(const file of proofFiles){sourceHashes[file]=sha256(await fs.readFile(path.join(root,file)));assert.equal(sourceHashes[file],startingHashes[file],'Production source changed during acceptance: '+file);}
  await writeJson(proofLogPath(root,'M2-07/host-result.json'),{status:'PASS',checks,observations,sourceHashes});return {checks,observations};
 }finally{if(child){child.kill('SIGTERM');await new Promise(resolve=>{if(child.exitCode!==null)return resolve();const timer=setTimeout(()=>{child.kill('SIGKILL');resolve();},3500);child.once('exit',()=>{clearTimeout(timer);resolve();});});}await fs.unlink(connection).catch(()=>{});}
}
