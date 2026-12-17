import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { initializeGraph, call, writeEvidence } from './host.mjs';
import { ensureTags, ensureProperty, fixtureUuid, readSchema, nativeValue } from './native-schema.mjs';
import { uuidOf } from './seed.mjs';
import { startNativeHttp, httpCall } from './probe.mjs';
import { extensionRoot, root } from './runtime.mjs';
import fs from 'node:fs/promises';
import {proofLogPath} from './proof-logs.mjs';

export async function proveAuthoringScope(context) {
  const ready=await initializeGraph(context),schema=await readSchema(),tags=await ensureTags(ready.frame,schema),fields={};
  for(const key of ['legacy_properties','legacy_column_width','callout_kind','presentation_visibility','document_visibility','view','plugins'])fields[key]=await ensureProperty(ready.frame,schema.properties.find(p=>p.key===key));
  let page=await call(ready.frame,'Editor','getPage','Lecturer M1-06 Preserved Inputs');
  if(!page)page=await call(ready.frame,'Editor','createPage','Lecturer M1-06 Preserved Inputs',{}, {createFirstBlock:false,redirect:false});
  await call(ready.frame,'Editor','addBlockTag',uuidOf(page),uuidOf(tags.publication));
  const uuid=await fixtureUuid('m106.retired');
  if(!await call(ready.frame,'Editor','getBlock',uuid))await call(ready.frame,'Editor','insertBlock',uuidOf(page),'Preserved historical native data',{sibling:false,end:true,customUUID:uuid});
  await call(ready.frame,'Editor','addBlockTag',uuid,uuidOf(tags.callout));
  for(const [key,value]of Object.entries({legacy_properties:'p.layout:: split-x',legacy_column_width:2,callout_kind:'warning',presentation_visibility:'hide',document_visibility:'show',view:'support'}))await nativeValue(ready.frame,uuid,fields[key],value);
  await nativeValue(ready.frame,uuidOf(page),fields.plugins,'[]');
  assert.equal((await startNativeHttp(context)).connected,true);
  async function read(uuid){const r=await httpCall(context.config,'logseq.DB.datascriptQuery',[`[:find (pull ?e [*]) :in $ :where [?e :block/uuid #uuid "${uuid}"]]`]);assert.equal(r.status,200);assert.equal(r.body.length,1);return r.body[0][0];}
  const before=await read(uuid),beforeDefinitions={};
  for(const key of Object.keys(fields))beforeDefinitions[key]=await read(uuidOf(fields[key].property));
  await call(ready.frame,'App','pushState','page',{name:uuidOf(page)});
  await context.page.locator(`.ls-block[blockid="${uuid}"]`).first().waitFor({state:'visible',timeout:15_000});
  await context.page.waitForTimeout(400);
  const after=await read(uuid),afterDefinitions={};
  for(const key of ['legacy_properties','legacy_column_width','callout_kind','presentation_visibility','document_visibility','view'])assert.deepEqual(after[fields[key].property.ident],before[fields[key].property.ident]);
  assert.equal(after.title,before.title);assert.ok(after.tags.some(t=>t.id===tags.callout.id));
  for(const key of Object.keys(fields)){afterDefinitions[key]=await read(uuidOf(fields[key].property));assert.equal(afterDefinitions[key].uuid,beforeDefinitions[key].uuid);}
  const pageRaw=await read(uuidOf(page));
  const {attr}=await import(pathToFileURL(path.join(extensionRoot,'src/model.js')).href);
  const {retiredInputDiagnostics}=await import(pathToFileURL(path.join(extensionRoot,'src/authoring-scope.js')).href);
  const {normalizeAuthoringValue,authoringContract}=await import(pathToFileURL(path.join(extensionRoot,'src/authoring-contract.js')).href);
  const {availableChoices}=await import(pathToFileURL(path.join(extensionRoot,'src/field-ui.js')).href);
  const diagnostics=retiredInputDiagnostics(schema,['callout'],{legacy_properties:'p.layout:: split-x',legacy_column_width:2,callout_kind:'warning',presentation_visibility:'hide',document_visibility:'show',view:'support'});
  assert.ok(diagnostics.some(d=>d.code==='RETIRED_NATIVE_TYPE'));
  assert.ok(diagnostics.some(d=>d.code==='RETIRED_NATIVE_FIELD'&&d.key==='legacy_properties'));
  assert.ok(diagnostics.some(d=>d.code==='RETIRED_NATIVE_CHOICE'&&d.choice==='support'));
  const pluginsRaw=attr(pageRaw,fields.plugins.property.ident);
  let decoded=pluginsRaw,pluginsValueNode=null;
  if(pluginsRaw&&typeof pluginsRaw==='object') {
    const response=await httpCall(context.config,'logseq.DB.datascriptQuery',[`[:find (pull ?e [*]) :in $ :where [(identity ${pluginsRaw.id}) ?e]]`]);
    assert.equal(response.status,200);assert.equal(response.body.length,1);pluginsValueNode=response.body[0][0];
    decoded=attr(pluginsValueNode,'logseq.property/value')??attr(pluginsValueNode,'block/title');
  }
  assert.equal(decoded,'[]');
  const contract=authoringContract(schema),field=contract.fields.find(f=>f.key==='plugins');
  assert.deepEqual(normalizeAuthoringValue(field,decoded),{state:'value',value:[]});
  assert.ok(!availableChoices(fields.view.spec,{block_type:'block'}).some(c=>c.legacy));
  assert.ok(availableChoices(fields.view.spec,{block_type:'block'},'support').some(c=>c.key==='support'));
  const evidence=proofLogPath(root,'M1-06');await fs.mkdir(evidence,{recursive:true});
  await context.page.screenshot({path:path.join(evidence,'preserved-native-inputs.png')});
  return writeEvidence('M1-06',context.config,{status:'DONE',host:ready.host,commands:['npm test (extension)','npm test (isolated e2e)','python3 scripts/migration/generate_integration_matrix.py --check'],
    native:{before,after,beforeDefinitions,afterDefinitions,pageRaw,pluginsValueNode,pluginsDecoded:decoded,diagnostics},
    checks:{openingRetainsHistoricalFieldsAndTag:true,definitionsRetainUuid:true,retiredChoicesNotOfferedForNewValues:true,storedRetiredChoicePreserved:true,explicitEmptyCompositionListRoundTrips:true},
    limitations:['Native preservation and contract scope only. Matrix pending entries are implementation obligations, not renderer qualification. Production retirement diagnostics and export behavior remain M3/M10 integration.']});
}
