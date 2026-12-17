import test from 'node:test';
import assert from 'node:assert/strict';
import { ChoiceRegistration, CHOICE_ORIGIN, CHOICE_LINK, checkChoiceNode } from '../src/choices.js';
import { MemoryGateway } from './mock-gateway.js';
import { entityId, entityUuid, resolveSchema } from '../src/model.js';
import definition from '../config/schema.js';
const schema = await resolveSchema(definition);
const spec = schema.properties.find(p=>p.key==='outputs');
async function fixture(options = {}) {
  const memory = new MemoryGateway(), calls=[], logs=[];
  const property = await memory.createProperty(spec);
  const candidates = await Promise.all(spec.choices.map(c=>memory.createChoice(property,c)));
  memory.writes=[];
  const relation={'db/id':93,'db/ident':CHOICE_ORIGIN,'logseq.property/type':'entity','db/cardinality':'db.cardinality/one'};
  const gateway={
    graphToken:()=>memory.graphToken(), choices:p=>memory.choices(p), byUuid:uuid=>memory.byUuid(uuid),
    property:async k=>{assert.equal(k,CHOICE_ORIGIN);return relation;},
    tagProperties:{definition:async p=>{
      const actual=await memory.byUuid(entityUuid(p));
      assert.equal(actual.kind,'property');
      assert.equal(entityId(p),entityId(actual));
      assert.ok(actual['db/ident'].startsWith('plugin.property.logseq-lecturer/'));
      return actual;
    }}
  };
  const sdk={Editor:{
    upsertBlockProperty:async(uuid,key,id,opts)=>{
      calls.push(['upsert',uuid,key,id,opts]);
      if(options.metadataError)throw options.metadataError;
      const actual=memory.get(await memory.byUuid(uuid));
      if(!options.dropMetadata)actual[key]=id;
      if(options.switchGraph)memory.token='another-graph';
    },
    addPropertyValueChoices:async(uuid,ids)=>{
      calls.push(['register',uuid,ids]);
      if(options.registrationError)throw options.registrationError;
      if(options.dropRegistration)return;
      const p=await memory.byUuid(uuid);
      await memory.registerChoices(p,await Promise.all(ids.map(id=>memory.byUuid(id))));
      if(options.removeUnrelated)memory.entities.delete(options.removeUnrelated);
    }
  }};
  return {memory,property,candidates,relation,gateway,sdk,calls,logs,adapter:new ChoiceRegistration(gateway,sdk,s=>logs.push(s))};
}

test('raw registration reproduces the missing-provenance invalid-data error',async()=>{
  const f=await fixture();
  await assert.rejects(f.sdk.Editor.addPropertyValueChoices(entityUuid(f.property),f.candidates.map(entityUuid)),/DB write failed with invalid data/);
  assert.equal((await f.memory.choices(f.property)).length,0);
});
test('adapter prepares required provenance before calling the native choice API',async()=>{
  const f=await fixture();const result=await f.adapter.register(f.property,f.candidates,spec);
  assert.equal(result.length,spec.choices.length);
  assert.deepEqual(f.calls.map(c=>c[0]),[...spec.choices.map(()=>'upsert'),'register']);
  assert.deepEqual(f.calls[0],['upsert',spec.choices[0].uuid,CHOICE_ORIGIN,entityId(f.property),{reset:false,entityId:true}]);
  assert.deepEqual(f.calls.at(-1),['register',entityUuid(f.property),spec.choices.map(c=>c.uuid)]);
  assert.match(f.logs.at(-1),new RegExp(`${spec.choices.length}/${spec.choices.length} \\(origin \\+ choice links\\)`));
});
test('retries preserve all existing choice and property UUIDs and IDs',async()=>{
  const f=await fixture();const before=[...f.memory.entities].map(([id,e])=>[id,entityUuid(e)]);
  await f.adapter.register(f.property,f.candidates,spec);f.calls.length=0;
  await f.adapter.register(f.property,f.candidates,spec);
  assert.deepEqual([...f.memory.entities].map(([id,e])=>[id,entityUuid(e)]),before);
  assert.equal(f.calls.length,0);
});
test('partial provenance can be resumed without rewriting the already-prepared choice',async()=>{
  const f=await fixture();f.memory.get(f.candidates[0])[CHOICE_ORIGIN]=entityId(f.property);
  await f.adapter.register(f.property,f.candidates,spec);
  assert.equal(f.calls.filter(c=>c[0]==='upsert').length,spec.choices.length-1);assert.equal(f.calls[0][1],spec.choices[1].uuid);
});
test('silent metadata no-op stops before the native registration call',async()=>{
  const f=await fixture({dropMetadata:true});
  await assert.rejects(f.adapter.register(f.property,f.candidates,spec),/Missing choice provenance/);
  assert.equal(f.calls.filter(c=>c[0]==='register').length,0);
});
test('permission errors are not bypassed or retried as raw transactions',async()=>{
  const f=await fixture({metadataError:new Error('Permission denied')});
  await assert.rejects(f.adapter.register(f.property,f.candidates,spec),e=>e.message.includes('Permission denied')&&e.message.includes('Prepare required choice provenance')&&e.message.includes('Editor.upsertBlockProperty'));
  assert.equal(f.calls.length,1);
});
test('generic registration failure retains resolved metadata and exact SDK call',async()=>{
  const f=await fixture({registrationError:new Error('DB write failed with invalid data')});
  await assert.rejects(f.adapter.register(f.property,f.candidates,spec),e=>e.message.includes('Editor.addPropertyValueChoices')&&e.message.includes('origin')&&e.message.includes(spec.choices[0].uuid)&&e.message.includes('invalid data'));
  assert.equal(f.calls.length,spec.choices.length+1);
});
test('readback catches success-shaped registration no-op',async()=>{
  const f=await fixture({dropRegistration:true});
  await assert.rejects(f.adapter.register(f.property,f.candidates,spec),/Missing registered choice/);
});
test('conflicting provenance on the last choice blocks all writes',async()=>{
  const f=await fixture();f.memory.get(f.candidates[1])[CHOICE_ORIGIN]=999;
  await assert.rejects(f.adapter.register(f.property,f.candidates,spec),/Conflicting choice provenance/);
  assert.equal(f.calls.length,0);
});
test('choice assigned to another property cannot be adopted',async()=>{
  const f=await fixture();f.memory.get(f.candidates[0])[CHOICE_LINK]=[999];
  await assert.rejects(f.adapter.register(f.property,f.candidates,spec),/different closed-value property/);
  assert.equal(f.calls.length,0);
});
test('both parent and page must be the expected property',async()=>{
  for(const key of ['block/parent','block/page']){
    const f=await fixture();f.memory.get(f.candidates[0])[key]=999;
    await assert.rejects(f.adapter.register(f.property,f.candidates,spec),/another location/);assert.equal(f.calls.length,0);
  }
});
test('manifest identity mismatch or duplicate input cannot cause a write',async()=>{
  const f=await fixture();
  await assert.rejects(f.adapter.register(f.property,f.candidates,{...spec,key:'other'}),/matching Lecturer/);
  await assert.rejects(f.adapter.register(f.property,[f.candidates[0],f.candidates[0]],spec),/unique deterministic/);
  assert.equal(f.calls.length,0);
});
test('native built-in relation must already exist with a compatible datatype',async()=>{
  const f=await fixture();f.relation['logseq.property/type']='default';
  await assert.rejects(f.adapter.register(f.property,f.candidates,spec),/unavailable or incompatible/);
  assert.equal(f.calls.length,0);
});
test('a schema/page identity in place of a choice is refused',async()=>{
  const f=await fixture();f.memory.get(f.candidates[0])['db/ident']='plugin.class.logseq-lecturer/Fake';
  await assert.rejects(f.adapter.register(f.property,f.candidates,spec),/schema\/page\/recycled/);assert.equal(f.calls.length,0);
});
test('missing outline order is reported before any write',async()=>{
  const f=await fixture();delete f.memory.get(f.candidates[0])['block/order'];
  await assert.rejects(f.adapter.register(f.property,f.candidates,spec),/required title or outline order/);assert.equal(f.calls.length,0);
});
test('unknown choice labels remain intact and unrelated choices remain linked',async()=>{
  const f=await fixture();f.memory.get(f.candidates[0])['block/title']='Renamed presentation';
  const other=f.memory.insert({'block/title':'Custom','block/closed-value-property':[entityId(f.property)]});
  await f.adapter.register(f.property,f.candidates,spec);
  assert.equal((await f.memory.byUuid(spec.choices[0].uuid))['block/title'],'Renamed presentation');
  assert.ok((await f.memory.choices(f.property)).some(c=>entityId(c)===entityId(other)));
});
test('duplicate label in another choice node blocks registration',async()=>{
  const f=await fixture();f.memory.insert({'block/title':'Presentation','block/closed-value-property':[entityId(f.property)]});
  await assert.rejects(f.adapter.register(f.property,f.candidates,spec),/Another choice already/);assert.equal(f.calls.length,0);
});
test('graph switch after first metadata write prevents further operations',async()=>{
  const f=await fixture({switchGraph:true});await assert.rejects(f.adapter.register(f.property,f.candidates,spec),/Graph changed/);assert.equal(f.calls.length,1);
});
test('final validation demands metadata as well as registration',async()=>{
  const f=await fixture();const node=f.memory.get(f.candidates[0]);node[CHOICE_LINK]=[entityId(f.property)];
  assert.throws(()=>checkChoiceNode(node,f.property,spec.choices[0],{requireOrigin:true,requireLink:true}),/Missing choice provenance/);
});
