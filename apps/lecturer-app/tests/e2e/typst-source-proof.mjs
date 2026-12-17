import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {initializeGraph,call} from './host.mjs';
import {ensureTags,ensureProperty,fixtureUuid,readSchema,nativeValue} from './native-schema.mjs';
import {uuidOf,idOf} from './seed.mjs';
import {startNativeHttp,httpCall} from './probe.mjs';
import {root,extensionRoot,sha256} from './runtime.mjs';
import {proofLogPath} from './proof-logs.mjs';
export async function captureTypstSources(context) {
 const ready=await initializeGraph(context),schema=await readSchema(),tags=await ensureTags(ready.frame,schema),fields={};
 for(const p of schema.properties.filter(p=>p.export?.path.startsWith('source.')))fields[p.key]=await ensureProperty(ready.frame,p);
 let library=await call(ready.frame,'Editor','getPage','Lecturer M0-05 Native Sources');
 if(!library)library=await call(ready.frame,'Editor','createPage','Lecturer M0-05 Native Sources',{}, {createFirstBlock:false,redirect:false});
 const sources=[],contributors={};
 for(const [name,title]of [['a','Earlier canonical native book'],['b','Later canonical native book']]) {
  const uuid=await fixtureUuid('m005.source.'+name);
  if(!await call(ready.frame,'Editor','getBlock',uuid))await call(ready.frame,'Editor','insertBlock',uuidOf(library),title,{sibling:false,end:true,customUUID:uuid});
  await call(ready.frame,'Editor','addBlockTag',uuid,uuidOf(tags.source));sources.push(uuid);contributors[uuid]=[];
  for(const [k,v]of Object.entries({source_type:'book',source_issued_year:2024,source_issued_month:3,source_publisher:'Fixture Press'}))await nativeValue(ready.frame,uuid,fields[k],v);
  for(const [index,data]of [{given:'Zed',family:'Zeta'},{organization:'Fixture Research Group'},{given:'Ada',family:'Alpha'}].entries()) {
   const id=await fixtureUuid('m005.source.'+name+'.author.'+index);
   if(!await call(ready.frame,'Editor','getBlock',id))await call(ready.frame,'Editor','insertBlock',uuid,'Contributor '+index,{sibling:false,end:true,customUUID:id});
   await call(ready.frame,'Editor','addBlockTag',id,uuidOf(tags['source-contributor']));
   await nativeValue(ready.frame,id,fields.contributor_role,'author');
   for(const [k,v]of Object.entries(data))await nativeValue(ready.frame,id,fields['contributor_'+k],v);
   contributors[uuid].push(id);
  }
 }
 assert.equal((await startNativeHttp(context)).connected,true);
 async function read(method,args){const r=await httpCall(context.config,method,args);assert.equal(r.status,200);assert.ok(!r.body?.error);return r.body;}
 async function pull(uuid){const r=await read('logseq.DB.datascriptQuery',[`[:find (pull ?e [*]) :in $ :where [?e :block/uuid #uuid "${uuid}"]]`]);assert.equal(r.length,1);return r[0][0];}
 const raw={};for(const uuid of [...sources,...Object.values(contributors).flat()])raw[uuid]=await pull(uuid);
 const {attr}=await import(pathToFileURL(path.join(extensionRoot,'src/model.js')).href);
 const {decodePropertyValue}=await import(pathToFileURL(path.join(extensionRoot,'src/api.js')).href);
 const {normalizeSourceRecord}=await import(pathToFileURL(path.join(extensionRoot,'src/source-record-contract.js')).href);
 const referenced=new Map(),known=new Map();
 for(const f of Object.values(fields))for(const c of f.spec.choices??[])known.set(idOf(await call(ready.frame,'Editor','getBlock',c.uuid)),c);
 for(const row of Object.values(raw))for(const f of Object.values(fields))for(const v of [attr(row,f.property.ident)].flat())if(v&&typeof v==='object'&&Number.isInteger(v.id)&&!referenced.has(v.id)) {
  const r=await read('logseq.DB.datascriptQuery',[`[:find (pull ?e [*]) :in $ :where [(identity ${v.id}) ?e]]`]);assert.equal(r.length,1);referenced.set(v.id,r[0][0]);
 }
 function decode(row,contributor=false) {
  const result={uuid:row.uuid,...(!contributor?{title:row.title,graphUuid:ready.nativeGraphUuid}: {})};
  for(const f of Object.values(fields))if(f.spec.key.startsWith(contributor?'contributor_':'source_')) {
   const v=decodePropertyValue(attr(row,f.property.ident),f.spec,known,referenced);if(v===undefined)continue;
   const parts=f.spec.export.path.slice(contributor?'source.contributor.'.length:'source.'.length).split('.');let out=result;
   for(const k of parts.slice(0,-1))out=out[k]??={};out[parts.at(-1)]=v;
  }return result;
 }
 const normalized=[],trees={};
 for(const uuid of sources) {
  const tree=await read('logseq.Editor.getBlock',[uuid,{includeChildren:true}]);trees[uuid]=tree;
  const order=tree.children.map(n=>n.uuid).filter(v=>contributors[uuid].includes(v));assert.deepEqual(order,contributors[uuid]);
  normalized.push(normalizeSourceRecord({...decode(raw[uuid]),contributors:order.map(id=>decode(raw[id],true))},ready.nativeGraphUuid));
 }
 assert.deepEqual(normalized[0].authors.map(a=>a.family??a.organization),['Zeta','Fixture Research Group','Alpha']);
 const payload={inputFingerprint:context.config.inputFingerprint,host:ready.host,graphUuid:ready.nativeGraphUuid,
  provenance:'Paired same-author/same-year sources authored through native SDK and captured through selected HTTP; not synthetic normalized records',
  raw,trees,referenced:Object.fromEntries(referenced),propertyBindings:Object.fromEntries(Object.entries(fields).map(([k,f])=>[k,f.property])),normalized};
 const bytes=JSON.stringify(payload,null,2)+'\n',hash=sha256(bytes),target=proofLogPath(root,'M0-05/native-sources',hash+'.json');
 await fs.mkdir(path.dirname(target),{recursive:true});await fs.writeFile(target,bytes);return target;
}
