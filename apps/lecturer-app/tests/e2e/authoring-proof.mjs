import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { call, initializeGraph } from './host.mjs';
import { ensureProperty, fixtureUuid, readSchema } from './native-schema.mjs';
import { idOf, uuidOf } from './seed.mjs';
import { httpCall, startNativeHttp } from './probe.mjs';
import { extensionRoot, sha256 } from './runtime.mjs';

export async function seedOutputPresence(context) {
  const ready=await initializeGraph(context),schema=await readSchema();
  const spec=schema.properties.find(p=>p.key==='outputs'),field=await ensureProperty(ready.frame,spec);
  const name='Lecturer M1-01 Output Presence';
  let page=await call(ready.frame,'Editor','getPage',name);
  if(!page)page=await call(ready.frame,'Editor','createPage',name,{}, {createFirstBlock:false,redirect:false});
  const tag=schema.tags.find(t=>t.key==='publication');
  if(!await call(ready.frame,'Editor','getTag',tag.uuid))await call(ready.frame,'Editor','createTag','ll.Lecture',{uuid:tag.uuid});
  await call(ready.frame,'Editor','addBlockTag',uuidOf(page),tag.uuid);
  const roles={page:uuidOf(page)};
  for(const role of ['disabled','missing','nativeEmpty']) {
    const uuid=await fixtureUuid(`m101.${role}`);
    if(!await call(ready.frame,'Editor','getBlock',uuid))await call(ready.frame,'Editor','insertBlock',uuidOf(page),`M1-01 ${role}`,{customUUID:uuid,sibling:false,end:true});
    await call(ready.frame,'Editor','addBlockTag',uuid,tag.uuid);roles[role]=uuid;
  }
  const choice=field.choices.find(c=>uuidOf(c)===spec.choices.find(c=>c.key==='none').uuid);
  assert.ok(choice,'Explicit native none choice must exist');
  for(const role of ['page','disabled'])await call(ready.frame,'Editor','upsertBlockProperty',roles[role],spec.apiKey,[idOf(choice)],{entityId:true,reset:true});
  for(const role of ['missing','nativeEmpty'])await call(ready.frame,'Editor','upsertBlockProperty',roles[role],spec.apiKey,[],{entityId:true,reset:true});
  return {roles,property:field.property,choice,nativeGraphUuid:ready.nativeGraphUuid};
}

export async function readOutputPresence(context,seed) {
  const ready=await initializeGraph(context);assert.equal(ready.nativeGraphUuid,seed.nativeGraphUuid);
  assert.equal((await startNativeHttp(context)).connected,true);
  const captures={};
  for(const [role,uuid]of Object.entries(seed.roles)) {
    const response=await httpCall(context.config,'logseq.DB.datascriptQuery',[`[:find (pull ?e [*]) :in $ :where [?e :block/uuid #uuid "${uuid}"]]`]);
    assert.equal(response.status,200);assert.equal(response.body.length,1);captures[role]=response.body[0][0];
  }
  const ident=seed.property.ident;
  assert.ok(ident,'Native property ident required');
  for(const role of ['page','disabled'])assert.deepEqual(captures[role][ident].map(v=>v.id),[idOf(seed.choice)]);
  for(const role of ['missing','nativeEmpty'])assert.equal(Object.hasOwn(captures[role],ident),false);
  const source=await fs.readFile(path.join(extensionRoot,'docs/authoring-contract.json'));
  const contract=JSON.parse(source),field=contract.fields.find(f=>f.key==='outputs');
  const {normalizeAuthoringValue}=await import(pathToFileURL(path.join(extensionRoot,'src/authoring-contract.js')).href);
  assert.deepEqual(normalizeAuthoringValue(field,['none']),{state:'value',value:[]});
  assert.deepEqual(normalizeAuthoringValue(field,undefined,{present:false}),{state:'missing'});
  return {host:ready.host,graph:ready.nativeGraphUuid,contractVersion:contract.version,schemaVersion:contract.schemaVersion,
    contractSha256:sha256(source),choiceUuid:uuidOf(seed.choice),propertyUuid:uuidOf(seed.property),propertyIdent:ident,captures,
    checks:{nativeNoneOnPageAndBlock:true,noneDistinctFromMissing:true,nativeEmptyStillAbsent:true,normalizesToExplicitEmptySet:true}};
}
