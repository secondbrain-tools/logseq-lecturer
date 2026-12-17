import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {initializeGraph,call,writeEvidence} from './host.mjs';
import {seedFixtureGraph} from './fixture-graph.mjs';
import {seedNativeAssets} from './native-media.mjs';
import {fixtureUuid} from './native-schema.mjs';
import {startNativeHttp,httpCall} from './probe.mjs';
import {uuidOf} from './seed.mjs';
import {root,outputRoot,sha256,writeJson} from './runtime.mjs';
import {proofLogPath} from './proof-logs.mjs';
const exec=promisify(execFile);
const canonical=v=>JSON.stringify(v);

export async function proveNativeAssets(context) {
 const ready=await initializeGraph(context),graph=await seedFixtureGraph(ready.frame);
 const native=await seedNativeAssets(context,ready,graph);
 let publication=await call(ready.frame,'Editor','getPage','Lecturer M0-04 Byte Export');
 if(!publication)publication=await call(ready.frame,'Editor','createPage','Lecturer M0-04 Byte Export',{}, {createFirstBlock:false,redirect:false});
 await call(ready.frame,'Editor','addBlockTag',uuidOf(publication),graph.tags.publication.uuid);
 const sourceOriginal={},sourceChanged={},addresses={},owners={};
 const fixtureDir=path.join(outputRoot,'fixtures');
 for(const kind of ['png','mp4','drawio'])sourceOriginal[kind]=await fs.readFile(path.join(fixtureDir,native[kind].sourceFile));
 const changedDir=path.join(outputRoot,'m004-changed');await fs.mkdir(changedDir,{recursive:true});
 await exec(path.join(root,'.cache/migration-proof-venv/bin/python'),['-c','from PIL import Image; import sys; Image.new("RGBA",(1,1),(255,0,0,255)).save(sys.argv[1])',path.join(changedDir,'sample.png')]);
 await exec('ffmpeg',['-y','-loglevel','error','-f','lavfi','-i','color=c=red:s=16x16:d=0.2','-c:v','mpeg4','-pix_fmt','yuv420p',path.join(changedDir,'sample.mp4')],{timeout:15_000});
 sourceChanged.png=await fs.readFile(path.join(changedDir,'sample.png'));sourceChanged.mp4=await fs.readFile(path.join(changedDir,'sample.mp4'));
 sourceChanged.drawio=Buffer.from(sourceOriginal.drawio.toString().replace('Native fixture','Changed fixture'));
 async function store(kind,bytes){
  const stored=await ready.frame.evaluate(async({name,bytes})=>window.logseq.Assets.makeSandboxStorage().setItem(name,{type:'Buffer',data:bytes}),{name:'m004-replace.'+kind,bytes:[...bytes]});
  assert.ok(path.resolve(stored).startsWith(path.join(ready.graph.path,'assets')+path.sep));
  if(addresses[kind])assert.equal(stored,addresses[kind]);addresses[kind]=stored;
 }
 async function block(role,text){const uuid=await fixtureUuid('m004.'+role);if(!await call(ready.frame,'Editor','getBlock',uuid))await call(ready.frame,'Editor','insertBlock',uuidOf(publication),text,{sibling:false,end:true,customUUID:uuid});return uuid;}
 for(const kind of ['png','mp4','drawio']) {
  await store(kind,sourceOriginal[kind]);
  await block('native.'+kind,'Native '+kind+' [['+native[kind].uuid+']]');
  const relative='../'+path.relative(ready.graph.path,addresses[kind]).split(path.sep).join('/');
  owners[kind]=await block('storage.'+kind,'Graph-owned '+kind+' ![SDK-owned '+kind+']('+relative+')');
 }
 assert.equal((await startNativeHttp(context)).connected,true);
 async function read(method,args){const r=await httpCall(context.config,method,args);assert.equal(r.status,200);assert.ok(!r.body?.error);return r.body;}
 async function pull(uuid){const rows=await read('logseq.DB.datascriptQuery',[`[:find (pull ?e [*]) :in $ :where [?e :block/uuid #uuid "${uuid}"]]`]);assert.equal(rows.length,1);return rows[0][0];}
 const assetRoot=await fs.realpath(path.join(ready.graph.path,'assets'));
 async function capture(){
  const id=await read('logseq.DB.datascriptQuery',['[:find (pull ?e [*]) :in $ :where [?e :db/ident :logseq.kv/local-graph-uuid]]']);assert.equal(id[0][0][':kv/value'],ready.nativeGraphUuid);
  const metadata={graphUuid:ready.nativeGraphUuid,graph:await read('logseq.App.getCurrentGraph',[]),publication:await read('logseq.Editor.getPage',[uuidOf(publication)]),tree:await read('logseq.Editor.getPageBlocksTree',[uuidOf(publication)]),assets:{},storageOwners:{}};
  const assets=[];
  for(const kind of ['png','mp4','drawio']) {
   const raw=await pull(native[kind].uuid);metadata.assets[kind]=raw;
   const filename=raw.uuid+'.'+raw[':logseq.property.asset/type'];assert.equal(filename,native[kind].nativeFilename);
   const source=await fs.realpath(path.join(assetRoot,filename));assert.ok(source.startsWith(assetRoot+path.sep));
   const bytes=await fs.readFile(source);assert.equal(sha256(bytes),raw[':logseq.property.asset/checksum']);assert.equal(bytes.length,raw[':logseq.property.asset/size']);
   assets.push({id:'native-'+kind,kind,nativeUuid:raw.uuid,logicalAddress:'assets/'+filename,bytes,sha256:sha256(bytes),provenance:'native Asset entity; checksum/type/size read through authenticated HTTP'});
   metadata.storageOwners[kind]=await pull(owners[kind]);
   const stored=await fs.realpath(addresses[kind]);assert.ok(stored.startsWith(assetRoot+path.sep));const owned=await fs.readFile(stored);
   assets.push({id:'storage-'+kind,kind,ownerUuid:owners[kind],logicalAddress:path.relative(ready.graph.path,stored).split(path.sep).join('/'),bytes:owned,sha256:sha256(owned),provenance:'real graph-owned SDK sandbox bytes; native content owner read through HTTP; no fake Asset UUID/checksum'});
  }
  return {metadata,assets,fingerprint:sha256(canonical({metadata,assets:assets.map(({bytes,...a})=>a)}))};
 }
 const attempts=[];
 async function acquire(name,afterRead,max=3){
  for(let attempt=1;attempt<=max;attempt++) {
   const first=await capture();if(afterRead)await afterRead(attempt);const second=await capture();
   attempts.push({name,attempt,first:first.fingerprint,second:second.fingerprint});
   if(first.fingerprint!==second.fingerprint)continue;
   const base=proofLogPath(root,'M0-04/snapshots',first.fingerprint);
   await fs.mkdir(base,{recursive:true});const files=[];
   for(const {bytes,...asset}of first.assets){const file=asset.id+'.'+asset.kind,target=path.join(base,file);try{assert.equal(sha256(await fs.readFile(target)),asset.sha256);}catch(e){if(e.code!=='ENOENT')throw e;await fs.writeFile(target,bytes,{flag:'wx',mode:0o444});}files.push({...asset,snapshotFile:file});}
   const snapshot={version:1,inputFingerprint:context.config.inputFingerprint,graphUuid:ready.nativeGraphUuid,title:first.metadata.publication.title??first.metadata.publication.name??first.metadata.publication.originalName??'Native byte export',fingerprint:first.fingerprint,metadata:first.metadata,assets:files};
   await writeJson(path.join(base,'snapshot.json'),snapshot);return {base,snapshot};
  }throw new Error('ASSET_ACQUISITION_UNSTABLE after '+max+' attempts');
 }
 async function convert(accepted){const result=await exec(path.join(root,'.cache/migration-proof-venv/bin/python'),[path.join(root,'scripts/verification/proof_assets.py'),path.join(accepted.base,'snapshot.json')],{cwd:root,timeout:120_000,maxBuffer:100_000});console.log(result.stdout.trim());return JSON.parse(await fs.readFile(path.join(accepted.base,'export.json'),'utf8'));}
 let original,changed,retry,exportOriginal,exportChanged;
 try {
  original=await acquire('original');exportOriginal=await convert(original);
  for(const kind of ['png','mp4','drawio'])await store(kind,sourceChanged[kind]);
  changed=await acquire('same-address-replaced');exportChanged=await convert(changed);assert.notEqual(original.snapshot.fingerprint,changed.snapshot.fingerprint);
  for(const kind of ['png','mp4','drawio']) {
   const id='storage-'+kind,old=original.snapshot.assets.find(a=>a.id===id),newer=changed.snapshot.assets.find(a=>a.id===id);
   assert.equal(old.logicalAddress,newer.logicalAddress);assert.notEqual(old.sha256,newer.sha256);
   assert.notEqual(exportOriginal.derivatives[id].key,exportChanged.derivatives[id].key);assert.notEqual(exportOriginal.derivatives[id].sha256,exportChanged.derivatives[id].sha256);
  }
  for(const a of original.snapshot.assets)assert.equal(sha256(await fs.readFile(path.join(original.base,a.snapshotFile))),a.sha256);
  let version=1;
  retry=await acquire('one-concurrent-edit',async attempt=>{if(attempt===1){version=0;await store('png',sourceOriginal.png);}});assert.equal(attempts.filter(a=>a.name==='one-concurrent-edit').length,2);
  await assert.rejects(acquire('continuous-edit',async()=>{version=1-version;await store('png',(version?sourceChanged:sourceOriginal).png);}),/ASSET_ACQUISITION_UNSTABLE/);
 } finally {for(const kind of ['png','mp4','drawio'])await store(kind,sourceOriginal[kind]);}
 const extraFiles=['tests/e2e/asset-proof.mjs','tests/e2e/specs/feasibility.spec.mjs','scripts/verification/proof_assets.py'];
 const proofInputs={};for(const file of extraFiles)proofInputs[file]=sha256(await fs.readFile(path.join(root,file)));
 return writeEvidence('M0-04',context.config,{status:'DONE',host:ready.host,proofInputs,
  commands:['LOGSEQ_E2E_PROFILE=feasibility-m004 npm run test:feasibility -- --grep M0-04'],
  snapshots:{original:path.relative(root,original.base),replaced:path.relative(root,changed.base),retry:path.relative(root,retry.base)},exports:{original:exportOriginal,replaced:exportChanged},attempts,
  checks:{nativeAssetBytesForAllThreeKinds:true,realImageVideoDrawioDerivatives:true,acceptedBytesIndependentOfLaterSourceEdits:true,sameLogicalAddressesProduceNewFingerprintsAndDerivatives:true,concurrentEditRetriesWithinBound:true,continuousEditFailsAfterBound:true},
  limitations:['Native Asset entity files are treated as checksum-bound immutable source objects. Same-address edit stress uses real SDK-owned graph asset files with native content owners, because the public SDK has no native Asset replacement operation. No fabricated Asset node/checksum or direct graph writes are used.',
   'Read consistency is bounded metadata-and-byte double collection, not a database transaction. Production M2/M3 integration remains gated.']});
}
