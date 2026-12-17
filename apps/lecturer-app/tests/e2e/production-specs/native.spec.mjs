import {test,expect} from '@playwright/test';
import {withHost,root,writeJson} from '../runtime.mjs';
import {initializeGraph,call} from '../host.mjs';
import {seedNativeAssets} from '../native-media.mjs';
import {fixtureUuid,nativeValue} from '../native-schema.mjs';
import {uuidOf,idOf} from '../seed.mjs';
import {captureTypstSources} from '../typst-source-proof.mjs';
import fs from 'node:fs/promises';
import {seedFixtureGraph} from '../fixture-graph.mjs';
import {startNativeHttp} from '../probe.mjs';
import {spawn} from 'node:child_process';
import path from 'node:path';
import {proofLogPath} from '../proof-logs.mjs';
test('M2 production: default HTTP gateway and native repository query the real DB',async()=>{
 test.setTimeout(900_000);
 await withHost(async context=>{
  const ready=await initializeGraph(context);const graph=await seedFixtureGraph(ready.frame);
  const assets=await seedNativeAssets(context,ready,graph);
  const sourceCapture=JSON.parse(await fs.readFile(await captureTypstSources(context),'utf8'));
  const publicationUuid=await fixtureUuid('m2.snapshot.publication');
  if(!await call(ready.frame,'Editor','getBlock',publicationUuid))await call(ready.frame,'Editor','insertBlock',graph.roles.carrier,'Production snapshot publication',{sibling:false,end:true,customUUID:publicationUuid});
  await call(ready.frame,'Editor','addBlockTag',publicationUuid,uuidOf(graph.tags.publication));
  await nativeValue(ready.frame,publicationUuid,graph.fields.design_profile,idOf(await call(ready.frame,'Editor','getPage',graph.roles.profile)));
  for(const [key,text]of [...Object.entries(assets).map(([k,v])=>[k,'Native '+k+' [['+v.uuid+']]']),['source','Cite [['+sourceCapture.normalized[0].uuid+']]']]) {
   const uuid=await fixtureUuid('m2.snapshot.'+key);if(!await call(ready.frame,'Editor','getBlock',uuid))await call(ready.frame,'Editor','insertBlock',publicationUuid,text,{sibling:false,end:true,customUUID:uuid});else await call(ready.frame,'Editor','updateBlock',uuid,text);
  }
  const original={},addresses={};
  for(const kind of ['png','mp4','drawio']) {
   original[kind]=await fs.readFile(path.join(root,'output/playwright/native/fixtures/sample.'+kind));
   addresses[kind]=await ready.frame.evaluate(async({name,bytes})=>window.logseq.Assets.makeSandboxStorage().setItem(name,{type:'Buffer',data:bytes}),{name:'m2-replace.'+kind,bytes:[...original[kind]]});
   const storageUuid=await fixtureUuid('m2.snapshot.storage.'+kind),text='![Owned file](../'+path.relative(ready.graph.path,addresses[kind]).split(path.sep).join('/')+')';
   if(!await call(ready.frame,'Editor','getBlock',storageUuid))await call(ready.frame,'Editor','insertBlock',publicationUuid,text,{sibling:false,end:true,customUUID:storageUuid});else await call(ready.frame,'Editor','updateBlock',storageUuid,text);
  }
  // Remove only the obsolete private fixture child from an earlier test revision.
  const obsolete=await fixtureUuid('m2.snapshot.storage');if(await call(ready.frame,'Editor','getBlock',obsolete))await call(ready.frame,'Editor','removeBlock',obsolete);
  expect((await startNativeHttp(context)).connected).toBe(true);
  async function probe(){return new Promise((resolve,reject)=>{
   const child=spawn(path.join(root,'.venv/bin/python'),[path.join(root,'scripts/verification/production_host_probe.py')],{cwd:root,stdio:['pipe','pipe','pipe']});let output='',error='';
   const timeout=setTimeout(()=>{child.kill('SIGTERM');const force=setTimeout(()=>child.kill('SIGKILL'),3000);child.once('close',()=>clearTimeout(force));reject(Error('Production probe timed out'));},300_000);
   child.stdout.on('data',v=>output+=v);child.stderr.on('data',v=>error+=v);child.on('error',reject);child.on('close',code=>{clearTimeout(timeout);if(code!==0)reject(Error('Production probe failed: '+error));else{try{resolve(JSON.parse(output));}catch(e){reject(e);}}});
   child.stdin.end(JSON.stringify({api:context.config.api,graphUuid:ready.nativeGraphUuid,roles:graph.roles,publicationUuid}));
  });}
  const result=await probe();
  const {execFile}=await import('node:child_process');const {promisify}=await import('node:util');const exec=promisify(execFile);
  const changed=path.join(root,'output/playwright/native/m2-replacement.png');
  await exec(path.join(root,'.venv/bin/python'),['-c','from PIL import Image;import sys;Image.new("RGBA",(1,1),(255,0,0,255)).save(sys.argv[1])',changed]);
  const video=path.join(root,'output/playwright/native/m2-replacement.mp4');
  await exec('ffmpeg',['-y','-loglevel','error','-f','lavfi','-i','color=c=red:s=16x16:d=0.2','-c:v','mpeg4','-pix_fmt','yuv420p',video],{timeout:15000});
  const replacement={png:await fs.readFile(changed),mp4:await fs.readFile(video),drawio:Buffer.from(original.drawio.toString().replace('Native fixture','Changed fixture'))};
  for(const kind of ['png','mp4','drawio']) {
   const secondAddress=await ready.frame.evaluate(async({name,bytes})=>window.logseq.Assets.makeSandboxStorage().setItem(name,{type:'Buffer',data:bytes}),{name:'m2-replace.'+kind,bytes:[...replacement[kind]]});expect(secondAddress).toBe(addresses[kind]);
  }
  const replaced=await probe();expect(replaced.snapshot.fingerprint).not.toBe(result.snapshot.fingerprint);result.sameAddressReplacement={};
  for(const kind of ['png','mp4','drawio']) {
   const oldAsset=result.snapshot.assets.find(a=>a.logicalAddress.endsWith('m2-replace.'+kind)),newAsset=replaced.snapshot.assets.find(a=>a.logicalAddress.endsWith('m2-replace.'+kind));
   expect(newAsset.sha256).not.toBe(oldAsset.sha256);expect(newAsset.derivativeKey).not.toBe(oldAsset.derivativeKey);expect(newAsset.derivativeSha256).not.toBe(oldAsset.derivativeSha256);
   expect((await fs.readFile(oldAsset.materialized)).toString('hex')).toBe(original[kind].toString('hex'));
   result.sameAddressReplacement[kind]={before:oldAsset,after:newAsset,acceptedOriginalUnchanged:true};
  }
  expect(Object.values(result.checks).every(Boolean)).toBe(true);
  await writeJson(proofLogPath(root,'M2-02/host-result.json'),{...result,inputFingerprint:context.config.inputFingerprint,host:ready.host});
 },{name:'production-native-discovery',server:true});
});
