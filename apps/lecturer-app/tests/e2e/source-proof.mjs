import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { initializeGraph, call, writeEvidence } from './host.mjs';
import { readSchema, ensureTags, ensureProperty, fixtureUuid, nativeValue } from './native-schema.mjs';
import { uuidOf, idOf } from './seed.mjs';
import { startNativeHttp, httpCall } from './probe.mjs';
import { extensionRoot, root, sha256, writeJson } from './runtime.mjs';

export async function proveNativeSources(context) {
  const ready=await initializeGraph(context),schema=await readSchema(),tags=await ensureTags(ready.frame,schema);
  const fields={};for(const spec of schema.properties.filter(p=>p.export?.path.startsWith('source.')))fields[spec.key]=await ensureProperty(ready.frame,spec);
  for(const key of ['source','source-contributor'])await call(ready.frame,'Editor','upsertBlockProperty',uuidOf(tags[key]),'logseq.property.class/properties',
    schema.tags.find(t=>t.key===key).properties.map(k=>idOf(fields[k].property)),{reset:true,entityId:true});
  const roles={},records={};
  let library=await call(ready.frame,'Editor','getPage','Lecturer M1-02 Source Library');
  if(!library)library=await call(ready.frame,'Editor','createPage','Lecturer M1-02 Source Library',{}, {createFirstBlock:false,redirect:false});
  roles.library=uuidOf(library);
  async function block(role,parent,title,tag='source-contributor') {
    const uuid=await fixtureUuid('m102.'+role);
    if(!await call(ready.frame,'Editor','getBlock',uuid))await call(ready.frame,'Editor','insertBlock',roles[parent],title,{sibling:false,end:true,customUUID:uuid});
    await call(ready.frame,'Editor','addBlockTag',uuid,uuidOf(tags[tag]));roles[role]=uuid;return uuid;
  }
  async function set(role,key,value){await nativeValue(ready.frame,roles[role],fields[key],value);}
  for(const type of ['article','book','chapter','proceedings','webpage','misc']) {
    if(type==='book') {
      let page=await call(ready.frame,'Editor','getPage','Lecturer M1-02 Source Book');
      if(!page)page=await call(ready.frame,'Editor','createPage','Lecturer M1-02 Source Book',{}, {createFirstBlock:false,redirect:false});
      roles[type]=uuidOf(page);await call(ready.frame,'Editor','addBlockTag',roles[type],uuidOf(tags.source));
    } else await block(type,'library',`Native source ${type}`,'source');
    await set(type,'source_type',type);
    await set(type,'source_issued_year',2024);
    if(['article','chapter','proceedings'].includes(type))await set(type,'source_container','Fixture collected work');
  }
  await set('book','source_publisher','Fixture Press');await set('book','source_issued_month',3);await set('book','source_isbn','978-0-00-000000-2');
  for(const [key,value]of Object.entries({citation_key:'fixture_article',original_title:'Original fixture title',translated_title:'Translated fixture title',volume:'7',issue:'2',pages:'10–19',edition:'Second',doi:'10.1234/fixture'}))await set('article','source_'+key,value);
  await set('webpage','source_url','https://example.org/source');
  const journal=await call(ready.frame,'Editor','createJournalPage','2024-04-05');
  await call(ready.frame,'Editor','upsertBlockProperty',roles.webpage,fields.source_accessed.spec.apiKey,idOf(journal),{reset:true,entityId:true});
  for(const [role,type,data]of [['author.z','author',{given:'Zed',family:'Zeta'}],['editor.z','editor',{family:'Omega'}],['author.org','author',{organization:'Fixture Research Group'}],['author.a','author',{given:'Ada',family:'Alpha'}],['editor.a','editor',{family:'Alpha'}]]) {
    await block(role,'book',role);await set(role,'contributor_role',type);
    for(const [key,value]of Object.entries(data))await set(role,'contributor_'+key,value);
  }
  for(const [role,type,key]of [['duplicate.a','misc','duplicate_key'],['duplicate.b','misc','duplicate_key'],['incomplete','article',null]]) {
    await block(role,'library',role,'source');await set(role,'source_type',type);if(key)await set(role,'source_citation_key',key);
  }
  await block('citation.publication','library','Source citation publication','publication');
  await block('chapter1','citation.publication','First citation chapter','chapter');
  await block('chapter2','citation.publication','Second citation chapter','chapter');
  for(const [role,parent]of [['citation.chapter1','chapter1'],['citation.chapter2','chapter2']]) {
    await block(role,parent,`Repeated citation [[${roles.book}]]`,'block');
  }
  assert.equal((await startNativeHttp(context)).connected,true);
  async function read(method,args){const r=await httpCall(context.config,method,args);assert.equal(r.status,200);assert.ok(!r.body?.error);return r.body;}
  async function pull(uuid){const rows=await read('logseq.DB.datascriptQuery',[`[:find (pull ?e [*]) :where [?e :block/uuid #uuid "${uuid}"]]`]);assert.equal(rows.length,1);return rows[0][0];}
  const captures={};for(const [role,uuid]of Object.entries(roles))captures[role]=await pull(uuid);
  const propertyDefinitions={},choiceDefinitions={};
  const tagDefinitions={};
  for(const key of ['source','source-contributor']) {
    const raw=await pull(uuidOf(tags[key]));tagDefinitions[key]=raw;
    assert.deepEqual(new Set(raw[':logseq.property.class/properties'].map(p=>p.id)),new Set(schema.tags.find(t=>t.key===key).properties.map(k=>idOf(fields[k].property))));
  }
  for(const [key,field]of Object.entries(fields)) {
    propertyDefinitions[key]=await pull(uuidOf(field.property));
    for(const c of field.spec.choices??[])choiceDefinitions[c.uuid]=await pull(c.uuid);
  }
  const model=await import(pathToFileURL(path.join(extensionRoot,'src/model.js')).href);
  const {decodePropertyValue}=await import(pathToFileURL(path.join(extensionRoot,'src/api.js')).href);
  const {normalizeSourceRecord,normalizeSourceRegistry}=await import(pathToFileURL(path.join(extensionRoot,'src/source-record-contract.js')).href);
  const known=new Map(Object.values(fields).flatMap(f=>(f.spec.choices??[]).map(c=>[idOf(choiceDefinitions[c.uuid]),c])));
  const referenced=new Map();
  for(const raw of Object.values(captures))for(const field of Object.values(fields))for(const v of [model.attr(raw,field.property.ident)].flat())if(v&&typeof v==='object'&&Number.isInteger(v.id)) {
    const rows=await read('logseq.DB.datascriptQuery',[`[:find (pull ?e [*]) :in $ :where [(identity ${v.id}) ?e]]`]);assert.equal(rows.length,1);referenced.set(v.id,rows[0][0]);
  }
  function decode(raw,contributor=false) {
    const result={uuid:raw.uuid,...(!contributor?{graphUuid:ready.nativeGraphUuid,title:raw.title}: {})};
    for(const f of Object.values(fields))if(f.spec.key.startsWith(contributor?'contributor_':'source_')) {
      const value=decodePropertyValue(model.attr(raw,f.property.ident),f.spec,known,referenced);if(value===undefined)continue;
      const parts=f.spec.export.path.slice(contributor?'source.contributor.'.length:'source.'.length).split('.');
      let out=result;for(const part of parts.slice(0,-1))out=out[part]??=( {} );out[parts.at(-1)]=value;
    }
    return result;
  }
  const bookTree=await read('logseq.Editor.getPageBlocksTree',[roles.book]);
  const contributorOrder=bookTree.map(n=>n.uuid).filter(uuid=>Object.values(roles).includes(uuid));
  assert.deepEqual(contributorOrder,['author.z','editor.z','author.org','author.a','editor.a'].map(k=>roles[k]));
  const decoded={};
  for(const type of ['article','book','chapter','proceedings','webpage','misc','duplicate.a','duplicate.b','incomplete']) {
    decoded[type]=decode(captures[type]);
    decoded[type].contributors=type==='book'?contributorOrder.map(uuid=>decode(Object.values(captures).find(n=>n.uuid===uuid),true)):[];
  }
  for(const type of ['article','book','chapter','proceedings','webpage','misc'])records[type]=normalizeSourceRecord(decoded[type],ready.nativeGraphUuid);
  assert.deepEqual(records.book.authors.map(c=>c.family??c.organization),['Zeta','Fixture Research Group','Alpha']);
  assert.deepEqual(records.book.editors.map(c=>c.family),['Omega','Alpha']);
  assert.deepEqual(records.book.issued,{year:2024,month:3});assert.equal(records.webpage.accessed,'2024-04-05');
  assert.equal(records.book.citationKey,normalizeSourceRecord({...decoded.book,title:'A renamed source'},ready.nativeGraphUuid).citationKey);
  assert.equal(normalizeSourceRegistry([decoded.book,decoded.book],ready.nativeGraphUuid).length,1);
  let renamedRaw;
  try {
    await call(ready.frame,'Editor','updateBlock',roles.misc,'Renamed native miscellaneous source');
    renamedRaw=await pull(roles.misc);
    assert.equal(renamedRaw.uuid,captures.misc.uuid);
    assert.equal(normalizeSourceRecord(decode(renamedRaw),ready.nativeGraphUuid).citationKey,records.misc.citationKey);
  } finally {await call(ready.frame,'Editor','updateBlock',roles.misc,captures.misc.title);}
  assert.throws(()=>normalizeSourceRegistry([decoded['duplicate.a'],decoded['duplicate.b']],ready.nativeGraphUuid),/SOURCE_KEY_COLLISION/);
  assert.throws(()=>normalizeSourceRecord(decoded.incomplete,ready.nativeGraphUuid),/SOURCE_METADATA_REQUIRED/);
  for(const role of ['citation.chapter1','citation.chapter2'])assert.ok(captures[role].refs.some(r=>r.id===captures.book.id));
  const nativeIdentRows=await read('logseq.DB.datascriptQuery',['[:find (pull ?e [*]) :where [?e :db/ident]]']);
  const nativeClasses=nativeIdentRows.map(r=>r[0]).filter(n=>String(n.ident).startsWith(':logseq.class/'));
  assert.ok(nativeClasses.length>5);assert.equal(nativeClasses.some(n=>/\/(Source|Book|Article)$/.test(n.ident)),false);
  const sourceContractBytes=await fs.readFile(path.join(extensionRoot,'docs/source-record-contract.json'));
  const payload={provenance:'real isolated native Logseq 2.0.2 HTTP reads; records authored through SDK; no Markdown importer',
    inputFingerprint:context.config.inputFingerprint,graphUuid:ready.nativeGraphUuid,roles,captures,tagDefinitions,propertyDefinitions,choiceDefinitions,
    referencedValues:Object.fromEntries(referenced),bookTree,contributorOrder,decoded,normalized:records,nativeClasses,
    renamedRaw,sourceContractSha256:sha256(sourceContractBytes)};
  const bytes=JSON.stringify(payload,null,2)+'\n',hash=sha256(bytes);
  const target=path.join(root,'tests/fixtures/logseq2/sources',hash,'native.json');
  await fs.mkdir(path.dirname(target),{recursive:true});await fs.writeFile(target,bytes);
  const fixture={path:path.relative(root,target),sha256:hash};
  await writeJson(path.join(root,'tests/fixtures/logseq2/source-manifest.json'),{version:1,inputFingerprint:context.config.inputFingerprint,fixture});
  return writeEvidence('M1-02',context.config,{status:'DONE',host:ready.host,sourceContractSha256:sha256(sourceContractBytes),fixture,
    commands:['npm run schema:export && npm run build && npm test (extension)','npm test (isolated e2e)'],
    checks:{nativeSourcePageAndBlock:true,sixNativeItemTypes:true,allSourceFieldsTyped:true,contributorOrderAndOrganizationPreserved:true,partialIssuedAndNativeAccessDate:true,duplicateKeysAndIncompleteMetadataDiagnosed:true,uuidKeysSurviveRename:true,repeatedCitationsAcrossSites:true,nativeBuiltinCatalogChecked:true},
    limitations:['Draft mapping, not production source loading or bibliography formatting. M0-05 and M9 remain open. The earlier e2e_source_* M0-03 candidate is not the production mapping.']});
}
