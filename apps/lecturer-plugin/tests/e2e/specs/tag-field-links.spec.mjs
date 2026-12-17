/** Linking fields to a tag in the real host (change speed-up-the-plugin, todo.md P1).
 * Logseq 2.0.2 rejects Editor.addTagProperty for a tag made by Editor.createTag with
 * "Not a valid tag", so the installer appends each field with Editor.upsertBlockProperty.
 * The same fields are linked to one tag that way, one write per field, and to another tag
 * with one write of the whole Tag Properties list. Both tags must store
 * the same relation, and neither way may change the field definitions. The time of both
 * ways is recorded. */
import {test,expect} from '@playwright/test';
import path from 'node:path';
import {withHost,outputRoot,writeJson} from '../runtime.mjs';
import {initializeGraph,call} from '../host.mjs';
import definition from '../../../config/schema.js';
import {resolveSchema,entityId,entityUuid,attr,referenceIds} from '../../../src/model.js';

const TAG_PROPERTIES='logseq.property.class/properties';
// Identity, names and time stamps differ between two tags by nature.
const VOLATILE=new Set(['content','full-title','ident','db/ident','db/id','id','block/uuid','uuid','block/title','title','block/name','name','block/created-at','created-at','block/updated-at','updated-at','block/order','order']);
const strip=entity=>Object.fromEntries(Object.entries(entity??{}).map(([k,v])=>[k.replace(/^:/,''),v]).filter(([k])=>!VOLATILE.has(k)).sort(([a],[b])=>a.localeCompare(b)));
const pull=(frame,uuid)=>call(frame,'DB','datascriptQuery',`[:find (pull ?e [*]) :where [?e :block/uuid #uuid "${uuid}"]]`).then(rows=>rows?.[0]?.[0]??null);

test('a tag stores the same fields after one write as after one write per field',async()=>{
  test.setTimeout(1_200_000);
  await withHost(async context=>{
    const {frame}=await initializeGraph(context);
    await frame.evaluate(()=>window.logseq.updateSettings({outlineMode:'minimal',nativeAuthoring:false,enableStyles:false}));
    const schema=await resolveSchema(definition);
    const keys=schema.tags.find(t=>t.key==='slide').properties;
    const fields=[];
    for(const key of keys){
      const spec=schema.properties.find(p=>p.key===key);
      let property=await call(frame,'Editor','getProperty',spec.apiKey);
      if(!property){await call(frame,'Editor','upsertProperty',spec.apiKey,{type:spec.type,cardinality:spec.cardinality,hide:false},{name:spec.apiKey});property=await call(frame,'Editor','getProperty',spec.apiKey);}
      fields.push(property);
    }
    const ids=fields.map(entityId);
    expect(ids.every(Number.isSafeInteger)).toBe(true);
    const single=await call(frame,'Editor','getTag','Link test single')||await call(frame,'Editor','createTag','Link test single');
    const batch=await call(frame,'Editor','getTag','Link test batch')||await call(frame,'Editor','createTag','Link test batch');
    const definitions=()=>Promise.all(fields.map(f=>pull(frame,entityUuid(f)).then(strip)));
    const before=await definitions();

    let started=Date.now();
    await call(frame,'Editor','upsertBlockProperty',entityUuid(batch),TAG_PROPERTIES,ids,{reset:true,entityId:true});
    const batchMs=Date.now()-started;
    const afterBatch=await definitions();

    started=Date.now();
    const rejected=await call(frame,'Editor','addTagProperty',entityUuid(single),entityUuid(fields[0])).then(()=>null,error=>/Not a valid tag/.test(String(error.message??error))?'Not a valid tag':String(error.message??error).slice(0,200));
    for(const field of fields)await call(frame,'Editor','upsertBlockProperty',entityUuid(single),TAG_PROPERTIES,entityId(field),{reset:false,entityId:true});
    const singleMs=Date.now()-started;
    const afterSingle=await definitions();

    const [a,b]=[await pull(frame,entityUuid(single)),await pull(frame,entityUuid(batch))];
    const linked=entity=>referenceIds(attr(entity,TAG_PROPERTIES)).sort((x,y)=>x-y);
    const result={fields:ids.length,addTagPropertyRejected:rejected,batchMs,singleMs,perFieldMs:singleMs/ids.length,
      single:strip(a),batch:strip(b),
      definitionsChangedByBatch:before.filter((d,i)=>JSON.stringify(d)!==JSON.stringify(afterBatch[i])).length,
      definitionsChangedBySingle:afterBatch.filter((d,i)=>JSON.stringify(d)!==JSON.stringify(afterSingle[i])).length};
    await writeJson(path.join(outputRoot,'tag-field-links-result.json'),result);
    expect(linked(b)).toEqual([...ids].sort((x,y)=>x-y));
    expect(linked(a)).toEqual(linked(b));
    expect(strip(a)).toEqual(strip(b));
    expect(result.definitionsChangedByBatch).toBe(0);
    expect(result.definitionsChangedBySingle).toBe(0);
  });
});
