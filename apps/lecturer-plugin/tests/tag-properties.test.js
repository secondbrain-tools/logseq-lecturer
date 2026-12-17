import test from 'node:test';
import assert from 'node:assert/strict';
import { TagPropertyCompatibility, TAG_PROPERTIES } from '../src/tag-properties.js';
import { LogseqGateway } from '../src/api.js';
import { entityId, entityUuid, entityTitle } from '../src/model.js';
import { MemoryGateway } from './mock-gateway.js';
const tagUuid='10000000-0000-5000-8000-000000000001';
const propertyUuid='10000000-0000-5000-8000-000000000002';
async function fixture({nativeError=null, drop=false}={}) {
  const memory=new MemoryGateway(), calls=[], logs=[];
  const tag=await memory.createTag('ll.Lecture',tagUuid);
  const property=await memory.createProperty({apiKey:'logseq_lecturer_outputs',label:'Outputs',type:'default',cardinality:'many'});
  memory.get(property)['block/uuid']=propertyUuid;property['block/uuid']=propertyUuid;
  const relation={'db/id':95,'block/uuid':'10000000-0000-4000-8000-000000000095','db/ident':TAG_PROPERTIES,'logseq.property/type':'property','db/cardinality':'db.cardinality/many'};
  const gateway={
    graphToken:()=>memory.graphToken(),
    rows:async(q)=>{
      assert.match(q,/:in \$/); const uuid=q.match(/#uuid "([^"]+)"/)[1];const e=await memory.byUuid(uuid);
      const expected=q.includes(':logseq.class/Tag]')?'tag':'property';return e?.kind===expected?[[e]]:[];
    },
    property:async key=>{assert.equal(key,TAG_PROPERTIES);return structuredClone(relation);}
  };
  const sdk={Editor:{
    addTagProperty:async(t,p)=>{calls.push(['add',t,p]);if(nativeError)throw nativeError;if(!drop)await memory.addTagProperty(tag,property);},
    removeTagProperty:async(t,p)=>{calls.push(['remove',t,p]);if(nativeError)throw nativeError;if(!drop)await memory.removeTagProperty(tag,property);},
    upsertBlockProperty:async(t,k,value,options)=>{calls.push(['upsert',t,k,value,options]);assert.equal(t,tagUuid);assert.equal(k,TAG_PROPERTIES);if(drop)return;const e=memory.get(tag);const incoming=Array.isArray(value)?value:[value];e[k]=options.reset?incoming:[...new Set([...(e[k]??[]),...incoming])];},
    removeBlockProperty:async(t,k)=>{calls.push(['clear',t,k]);if(!drop)delete memory.get(tag)[k];}
  }};
  const adapter=new TagPropertyCompatibility(gateway,sdk,s=>logs.push(s));
  return {adapter,gateway,sdk,memory,tag,property,relation,calls,logs};
}

test('native attachment is preferred and verified in the database',async()=>{
  const f=await fixture();await f.adapter.change(f.tag,f.property,true);
  assert.deepEqual(f.calls,[['add',tagUuid,propertyUuid]]);assert.match(f.logs.at(-1),/link verified/);
});
test('Setup waits on a slow native tag identity query before attempting field attachment', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const f = await fixture({ nativeError: 'Not a valid tag' });
  const calls = [];
  let startQuery, releaseQuery;
  const started = new Promise(resolve => { startQuery = resolve; });
  const sdk = {
    App: { getCurrentGraph: async () => ({ path: f.memory.token }) },
    Editor: { ...f.sdk.Editor, getProperty: f.gateway.property },
    DB: {
      datascriptQuery: async query => {
        calls.push(query);
        if (calls.length === 1) {
          await new Promise(resolve => {
            releaseQuery = resolve;
            startQuery();
          });
        }
        if (query.includes('identity 95')) return [[f.relation]];
        return f.gateway.rows(query);
      }
    }
  };
  const setup = new LogseqGateway(sdk, { schemaSetup: true, onDiagnostic: message => f.logs.push(message) });
  const ordinary = new LogseqGateway({
    App: { getCurrentGraph: () => new Promise(() => {}) },
    DB: { datascriptQuery: () => new Promise(() => {}) }
  });
  const attachment = setup.addTagProperty(f.tag, f.property);
  await started;
  const ordinaryQuery = assert.rejects(ordinary.parentEdges(), /8000 ms/);
  const nonQuery = assert.rejects(new LogseqGateway(ordinary.sdk, { schemaSetup: true, readRetryDelaysMs: [] }).graphToken(), /8000 ms/);
  t.mock.timers.tick(8_000);
  await Promise.all([ordinaryQuery, nonQuery]);
  assert.equal(calls.length, 1);
  assert.deepEqual(f.calls, []);
  assert.match(f.logs[0], /Still waiting for Logseq to finish a schema database query/);
  t.mock.timers.tick(4_000);
  releaseQuery();
  await attachment;
  assert.deepEqual(f.calls.map(([method]) => method), ['add', 'upsert']);
  assert.deepEqual(f.memory.get(f.tag)[TAG_PROPERTIES], [entityId(f.property)]);
  assert.match(f.logs.at(-1), /Stored field link verified/);
});
test('precise native tag validation error permits scalar reference append',async()=>{
  const f=await fixture({nativeError:new Error('Not a valid tag')});
  f.memory.get(f.tag)[TAG_PROPERTIES]=[701];
  await f.adapter.change(f.tag,f.property,true);
  assert.deepEqual(f.calls[1],['upsert',tagUuid,TAG_PROPERTIES,entityId(f.property),{reset:false,entityId:true}]);
  assert.deepEqual(f.memory.get(f.tag)[TAG_PROPERTIES],[701,entityId(f.property)]);
  assert.ok(f.logs.some(s=>s.startsWith('Compatibility:')));
});
test('string and structured property validation errors are supported',async()=>{
  for(const nativeError of ['Not a valid tag',{message:'Not a valid property'}]){
    const f=await fixture({nativeError});await f.adapter.change(f.tag,f.property,true);assert.equal(f.calls.length,2);
  }
});
test('existing membership is a read-only no-op on retries',async()=>{
  const f=await fixture({nativeError:'Not a valid tag'});f.memory.get(f.tag)[TAG_PROPERTIES]=[entityId(f.property)];
  await f.adapter.change(f.tag,f.property,true);assert.equal(f.calls.length,0);
});
test('permission, transport and unrelated validation errors never trigger fallback',async()=>{
  for(const message of ['Permission denied','Network timeout','Not a valid tag: permission denied','Other host error']){
    const f=await fixture({nativeError:new Error(message)});await assert.rejects(f.adapter.change(f.tag,f.property,true),e=>e.message.includes(message));
    assert.equal(f.calls.length,1);
  }
});
test('native type membership is required independently of the title and ident',async()=>{
  const f=await fixture();f.memory.get(f.tag).kind='block';
  await assert.rejects(f.adapter.change(f.tag,f.property,true),/Expected a stored native Tag/);assert.equal(f.calls.length,0);
});
test('field must be a true native Property, not a similarly named content block',async()=>{
  const f=await fixture();f.memory.get(f.property).kind='block';
  await assert.rejects(f.adapter.change(f.tag,f.property,true),/native Property/);assert.equal(f.calls.length,0);
});
test('wrong plugin ownership is rejected before mutations',async()=>{
  const f=await fixture();f.memory.get(f.tag)['db/ident']='plugin.class.foreign/Lecture';
  await assert.rejects(f.adapter.change(f.tag,f.property,true),/not owned/);assert.equal(f.calls.length,0);
});
test('stale graph-local IDs or idents are rejected before mutations',async()=>{
  const f=await fixture();await assert.rejects(f.adapter.change({...f.tag,'db/id':777},f.property,true),/identity changed/);
  assert.equal(f.calls.length,0);
});
test('recycled definitions cannot be used to bypass validation',async()=>{
  const f=await fixture();f.memory.get(f.tag)['logseq.property/deleted-at']=123;
  await assert.rejects(f.adapter.change(f.tag,f.property,true),/recycled/);assert.equal(f.calls.length,0);
});
test('unknown native relation schema prevents fallback creation or mutation',async()=>{
  const f=await fixture({nativeError:'Not a valid tag'});f.relation['logseq.property/type']='number';
  await assert.rejects(f.adapter.change(f.tag,f.property,true),/unsupported schema/);assert.equal(f.calls.length,1);
});
test('immediate verification catches silent failure of dedicated API',async()=>{
  const f=await fixture({drop:true});await assert.rejects(f.adapter.change(f.tag,f.property,true),/Missing tag-property assignment/);assert.equal(f.calls.length,1);
});
test('immediate verification catches silent failure of compatibility API',async()=>{
  const f=await fixture({nativeError:'Not a valid tag',drop:true});
  await assert.rejects(f.adapter.change(f.tag,f.property,true),e=>e.message.includes('Missing tag-property assignment')&&e.message.includes('fallbackArgs'));
  assert.equal(f.calls.length,2);
});
test('removal fallback preserves unrelated fields without clearing author values',async()=>{
  const f=await fixture({nativeError:'Not a valid tag'});f.memory.get(f.tag)[TAG_PROPERTIES]=[701,entityId(f.property),702];
  await f.adapter.change(f.tag,f.property,false);
  assert.deepEqual(f.calls[1],['upsert',tagUuid,TAG_PROPERTIES,[701,702],{reset:true,entityId:true}]);
  assert.deepEqual(f.memory.get(f.tag)[TAG_PROPERTIES],[701,702]);
});
test('removing the final field retracts only the tag definition relation',async()=>{
  const f=await fixture({nativeError:'Not a valid tag'});f.memory.get(f.tag)[TAG_PROPERTIES]=[entityId(f.property)];
  await f.adapter.change(f.tag,f.property,false);assert.deepEqual(f.calls[1],['clear',tagUuid,TAG_PROPERTIES]);
  assert.ok(await f.memory.byUuid(propertyUuid));
});
test('renamed tag and duplicate titles do not affect UUID-based attachment',async()=>{
  const f=await fixture({nativeError:'Not a valid tag'});f.memory.get(f.tag)['block/title']='My renamed publication';
  const other=f.memory.insert({'block/title':'My renamed publication',kind:'block'});
  await f.adapter.change(f.tag,f.property,true);
  assert.equal(f.calls[1][1],tagUuid);assert.equal(f.memory.get(other)[TAG_PROPERTIES],undefined);
});
test('graph switching after native rejection stops the fallback',async()=>{
  const f=await fixture();f.sdk.Editor.addTagProperty=async()=>{f.memory.token='another';throw new Error('Not a valid tag');};
  await assert.rejects(f.adapter.change(f.tag,f.property,true),/Graph changed/);assert.equal(f.calls.length,0);
});
test('mutating API diagnostics include identities and exact arguments',async()=>{
  const f=await fixture({nativeError:'Permission denied'});
  await assert.rejects(f.adapter.change(f.tag,f.property,true),e=>e.message.includes(tagUuid)&&e.message.includes(propertyUuid)&&e.message.includes('Editor.addTagProperty')&&e.message.includes('Permission denied'));
});
test('readback catches removal of unrelated existing fields',async()=>{
  const f=await fixture();f.memory.get(f.tag)[TAG_PROPERTIES]=[701];
  f.sdk.Editor.addTagProperty=async()=>{f.memory.get(f.tag)[TAG_PROPERTIES]=[entityId(f.property)];};
  await assert.rejects(f.adapter.change(f.tag,f.property,true),/Unrelated tag-property assignments changed/);
});

// Change speed-up-the-plugin, todo.md P1: the fields of a tag are linked with one checked write.
async function twoFields(){
  const f=await fixture();
  const second=await f.memory.createProperty({apiKey:'logseq_lecturer_audience',label:'Audience',type:'default',cardinality:'one'});
  const secondUuid='10000000-0000-5000-8000-000000000003';f.memory.get(second)['block/uuid']=secondUuid;second['block/uuid']=secondUuid;
  return {...f,second,secondUuid};
}
test('the missing fields of a tag are linked with one write of the whole relation',async()=>{
  const f=await twoFields();await f.memory.addTagProperty(f.tag,f.property);
  const after=await f.adapter.attach(f.tag,[f.property,f.second]);
  assert.deepEqual(f.calls,[['upsert',tagUuid,TAG_PROPERTIES,[entityId(f.property),entityId(f.second)],{reset:true,entityId:true}]]);
  assert.deepEqual(after[TAG_PROPERTIES],[entityId(f.property),entityId(f.second)]);
  assert.match(f.logs.at(-1),/1 field link verified: #ll.Lecture/);
});
test('a tag whose fields are all linked is not written',async()=>{
  const f=await twoFields();await f.memory.addTagProperty(f.tag,f.property);await f.memory.addTagProperty(f.tag,f.second);
  await f.adapter.attach(f.tag,[f.property,f.second]);
  assert.deepEqual(f.calls,[]);
});
test('a relation write that the host drops is reported with the missing field',async()=>{
  const f=await twoFields();f.sdk.Editor.upsertBlockProperty=async()=>{};
  await assert.rejects(f.adapter.attach(f.tag,[f.property,f.second]),/Missing tag-property assignment: ll.Lecture -> Outputs/);
});
test('a relation write that loses an existing field is reported',async()=>{
  const f=await twoFields();await f.memory.addTagProperty(f.tag,f.property);
  f.sdk.Editor.upsertBlockProperty=async()=>{f.memory.get(f.tag)[TAG_PROPERTIES]=[entityId(f.second)];};
  await assert.rejects(f.adapter.attach(f.tag,[f.second]),/Unrelated tag-property assignments changed/);
});
