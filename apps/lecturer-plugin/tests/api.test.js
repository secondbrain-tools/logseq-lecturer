import test from 'node:test';
import assert from 'node:assert/strict';
import { LogseqGateway, GraphSession } from '../src/api.js';
import { outlineReadSnapshot } from '../src/outline-snapshot.js';
const uuid='11111111-1111-5111-8111-111111111111';
test('plugin property creation omits obsolete public metadata rejected by DB graph validation',async()=>{
  const calls=[];
  const g=new LogseqGateway({Editor:{upsertProperty:async(...args)=>calls.push(args)}});
  g.property=async key=>({apiKey:key});
  assert.deepEqual(await g.createProperty({apiKey:'logseq_lecturer_outputs',type:'default',cardinality:'many'}),{apiKey:'logseq_lecturer_outputs'});
  assert.deepEqual(calls,[['logseq_lecturer_outputs',{type:'default',cardinality:'many',hide:false},{name:'logseq_lecturer_outputs'}]]);
});
test('only a new property DataScript read-back keeps waiting after eight seconds', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const property = { apiKey: 'logseq_lecturer_outputs', label: 'Outputs', type: 'default', cardinality: 'many' };
  const messages = [], calls = [];
  let completeReadback, startReadback;
  const started = new Promise(resolve => { startReadback = resolve; });
  const gateway = new LogseqGateway({
    Editor: {
      upsertProperty: async () => calls.push('write'),
      getProperty: async () => ({ id: 42, title: 'Outputs' })
    },
    DB: {
      datascriptQuery: async query => {
        calls.push(query);
        if (query.includes('identity 42')) {
          return new Promise(resolve => {
            completeReadback = resolve;
            startReadback();
          });
        }
        return new Promise(() => {});
      }
    }
  }, { onDiagnostic: message => messages.push(message) });
  const creation = gateway.createProperty(property);
  await started;
  const ordinary = assert.rejects(gateway.pull(43), /8000 ms/);
  await Promise.resolve();
  t.mock.timers.tick(7_999);
  assert.deepEqual(messages, []);
  t.mock.timers.tick(1);
  await ordinary;
  assert.equal(messages.length, 1);
  assert.match(messages[0], /verify property Outputs \[logseq_lecturer_outputs\]/);
  t.mock.timers.tick(4_000);
  completeReadback([[{ 'db/id': 42, 'db/ident': 'plugin.property.logseq-lecturer/outputs' }]]);
  assert.deepEqual(await creation, {
    id: 42, title: 'Outputs', 'db/id': 42, 'db/ident': 'plugin.property.logseq-lecturer/outputs'
  });
  t.mock.timers.tick(30_000);
  assert.equal(messages.length, 1);
  assert.equal(calls.filter(call => call === 'write').length, 1);
  assert.equal(calls.filter(call => call.includes('identity 42')).length, 1);
});

test('a slow host property lookup after creation uses the schema read budget', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const messages = [];
  let completeLookup, startLookup;
  const started = new Promise(resolve => { startLookup = resolve; });
  const gateway = new LogseqGateway({
    Editor: {
      upsertProperty: async () => {},
      getProperty: () => new Promise(resolve => { completeLookup = resolve; startLookup(); })
    },
    DB: { datascriptQuery: async () => [[{ 'db/id': 42 }]] }
  }, { onDiagnostic: message => messages.push(message) });
  const creation = gateway.createProperty({ apiKey: 'logseq_lecturer_presentation_media_autoscale', label: 'Presentation media autoscale' });
  await started;
  t.mock.timers.tick(12_000);
  assert.equal(messages.length, 1);
  assert.match(messages[0], /verify property Presentation media autoscale/);
  completeLookup({ id: 42 });
  assert.equal((await creation)['db/id'], 42);
});

const settle = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };

test('a host property lookup that never answers fails after the bounded checks without a second write', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let writes = 0, lookups = 0;
  const messages = [];
  const gateway = new LogseqGateway({
    Editor: { upsertProperty: async () => { writes++; }, getProperty: () => { lookups++; return new Promise(() => {}); } }
  }, { schemaSetup: true, onDiagnostic: message => messages.push(message) });
  let failure;
  const creation = gateway.createProperty({ apiKey: 'outputs' }).catch(error => { failure = error; });
  for (const ms of [30_000, 5_000, 30_000, 10_000, 30_000, 20_000, 30_000]) { await settle(); t.mock.timers.tick(ms); }
  await creation;
  assert.match(failure.message, /may already exist[\s\S]*30000 ms/);
  assert.equal(writes, 1);
  assert.equal(lookups, 4);
  assert.equal(messages.filter(m => /Repeating this read-only request/.test(m)).length, 3);
  assert.match(messages.find(m => /Repeating/.test(m)), /Editor\.getProperty\(outputs\) timed out[\s\S]*in 5 s \(attempt 2 of 4\)/);
});

test('a host bridge deferred timeout is retried and a later check succeeds', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let writes = 0, queries = 0;
  const gateway = new LogseqGateway({
    Editor: { upsertProperty: async () => { writes++; }, getProperty: async () => ({ id: 34942 }) },
    DB: { datascriptQuery: async () => { if (++queries === 1) throw new Error('[deferred timeout] async call #109'); return [[{ 'db/id': 34942 }]]; } }
  }, { schemaSetup: true });
  let created;
  const creation = gateway.createProperty({ apiKey: 'outputs' }).then(value => { created = value; });
  await settle(); t.mock.timers.tick(5_000); await creation;
  assert.equal(created['db/id'], 34942);
  assert.equal(writes, 1);
  assert.equal(queries, 2);
});

test('a property that is not visible yet is checked again before failing', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let lookups = 0;
  const gateway = new LogseqGateway({
    Editor: { upsertProperty: async () => {}, getProperty: async () => (++lookups < 3 ? null : { id: 7 }) },
    DB: { datascriptQuery: async () => [[{ 'db/id': 7 }]] }
  }, { schemaSetup: true });
  let created;
  const creation = gateway.createProperty({ apiKey: 'outputs' }).then(value => { created = value; });
  await settle(); t.mock.timers.tick(5_000); await settle(); t.mock.timers.tick(10_000); await creation;
  assert.equal(created['db/id'], 7);
  assert.equal(lookups, 3);
});

test('a non-timeout read error is not retried', async () => {
  let lookups = 0;
  const gateway = new LogseqGateway({
    Editor: { upsertProperty: async () => {}, getProperty: async () => { lookups++; throw new Error('API missing'); } }
  }, { schemaSetup: true });
  await assert.rejects(gateway.createProperty({ apiKey: 'outputs' }), /may already exist[\s\S]*API missing/);
  assert.equal(lookups, 1);
});

test('prompt property read-back clears its pending message', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const messages = [];
  const gateway = new LogseqGateway({
    Editor: { upsertProperty: async () => {}, getProperty: async () => ({ id: 42 }) },
    DB: { datascriptQuery: async () => [[{ 'db/id': 42 }]] }
  }, { onDiagnostic: message => messages.push(message) });
  assert.equal((await gateway.createProperty({ apiKey: 'outputs' }))['db/id'], 42);
  t.mock.timers.tick(30_000);
  assert.deepEqual(messages, []);
});
test('adapter sends entityId only when a caller marks a value as a reference', async () => {
  const calls=[]; const g=new LogseqGateway({Editor:{upsertBlockProperty:async(...a)=>calls.push(a)}});
  await g.setValue(uuid,{apiKey:'numeric'},42);
  await g.setValue(uuid,{apiKey:'enum'},42,{entityId:true});
  assert.deepEqual(calls[0],[uuid,'numeric',42,{reset:true,entityId:false}]);
  assert.deepEqual(calls[1],[uuid,'enum',42,{reset:true,entityId:true}]);
});
test('clearing a field retracts its value, not its definition', async () => {
  const calls=[]; const g=new LogseqGateway({Editor:{removeBlockProperty:async(...a)=>calls.push(a)}});
  await g.setValue(uuid,{apiKey:'field'},null); assert.deepEqual(calls,[[uuid,'field']]);
});
test('native choice and Node restriction APIs use different identity formats', async () => {
  const calls=[];const g=new LogseqGateway({Editor:{addPropertyValueChoices:async(...a)=>calls.push(['choices',...a]),setPropertyNodeTags:async(...a)=>calls.push(['tags',...a])}});
  const property={uuid:'property-uuid'}, nodes=[{uuid:'choice-uuid',id:4}], spec={key:'field'};
  g.choiceRegistration.register=async(...args)=>{calls.push(['checked-choices',...args]);};
  await g.registerChoices(property,nodes,spec);
  await g.restrictNodeTags(property,[{uuid:'tag-uuid',id:9}]);
  assert.deepEqual(calls,[['checked-choices',property,nodes,spec],['tags','property-uuid',[9]]]);
});
test('Datalog query inputs are safe EDN strings and retain namespaced results', async () => {
  const calls=[];const g=new LogseqGateway({DB:{datascriptQuery:async(...a)=>{calls.push(a);return [[{'db/id':4}]];}}});
  assert.deepEqual(await g.taggedNodes([1,2]),[{'db/id':4}]); assert.equal(calls[0][1],'[1 2]');
  await assert.rejects(g.taggedNodes(['1] bad']),/entity ID/);
});
test('unexpected host query result fails closed', async () => {
  const g=new LogseqGateway({DB:{datascriptQuery:async()=>null}});
  await assert.rejects(g.parentEdges(),/unsupported result/);
});
test('the outline read snapshot delegates queries through the gateway', async () => {
  const gateway = new LogseqGateway({ DB: { datascriptQuery: async () => [[42, 17]] } });
  assert.deepEqual(await outlineReadSnapshot(gateway).parentEdges(), [[42, 17]]);
});
test('graph identity without a URL/path is refused', async () => {
  const g=new LogseqGateway({App:{getCurrentGraph:async()=>({name:'same name'})}});
  await assert.rejects(g.graphToken(),/unambiguous/);
});
test('graph session checks before and after every write', async () => {
  let token='a',mutations=0;const g={graphToken:async()=>token}; const s=new GraphSession(g,'a',0,()=>0);
  await assert.rejects(s.write(async()=>{mutations++;token='b';}),/Graph changed/);assert.equal(mutations,1);
  await assert.rejects(s.write(async()=>{mutations++;}),/Graph changed/);assert.equal(mutations,1);
});
test('pull declares the implicit host database without an extra JS input', async () => {
  const calls=[];
  const g=new LogseqGateway({DB:{datascriptQuery:async(q,...args)=>{calls.push([q,args]);return [[{'db/id':42}]];}}});
  assert.equal((await g.pull(42))['db/id'],42);
  assert.match(calls[0][0],/:in \$ :where \[\(identity 42\)/);
  assert.deepEqual(calls[0][1],[]);
});
test('the old identity-only query is refused before reaching the host',async()=>{
  let calls=0; const g=new LogseqGateway({DB:{datascriptQuery:async()=>{calls++;}}});
  await assert.rejects(g.rows('[:find (pull ?e [*]) :where [(identity 42) ?e]]'),/must declare :in \$/);
  assert.equal(calls,0);
});
test('query errors retain actual query, explicit inputs and original cause',async()=>{
  const g=new LogseqGateway({DB:{datascriptQuery:async()=>{throw 'Extra inputs passed, expected: [], got: 1';}}});
  await assert.rejects(g.pull(42), e=>e.message.includes('Query: [:find') && e.message.includes('identity 42') && e.message.includes('Explicit query arguments (0): []') && e.message.includes('Extra inputs'));
});
test('read-only query preflight verifies its result before installation',async()=>{
  const g=new LogseqGateway({DB:{datascriptQuery:async(q,...args)=>{
    assert.equal(q,'[:find ?value :in $ :where [(identity 1) ?value]]');assert.equal(args.length,0);return [[1]];
  }}}); await g.checkQueryContract();
});
test('a swallowed query error cannot masquerade as successful preflight',async()=>{
  const g=new LogseqGateway({DB:{datascriptQuery:async()=>[]}});
  await assert.rejects(g.checkQueryContract(),/unexpected result/);
});
test('value-node reference collection preserves scalar numbers and booleans',async()=>{
 const {propertyReferenceIds,decodePropertyValue}=await import('../src/api.js');
 for(const type of ['number','checkbox']){
  const p={type,cardinality:'one'};
  assert.deepEqual(propertyReferenceIds([0,42,false,{id:34452}],p),[34452]);
  const value=type==='number'?0:false;
  assert.equal(decodePropertyValue({id:34452},p,new Map(),new Map([[34452,{':logseq.property/value':value}]])),value);
  assert.equal(decodePropertyValue(value,p,new Map()),value);
 }
 assert.deepEqual(propertyReferenceIds([42,{id:43}],{type:'default'}),[42,43]);
});

test('the setup gateway repeats a timed-out query that a write verification needs', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let queries = 0;
  const uuid = '00000002-2133-9251-1000-000000000000';
  const gateway = new LogseqGateway({
    DB: { datascriptQuery: async () => { if (++queries < 3) throw new Error('[deferred timeout] async call #184'); return [[{ 'db/id': 9 }]]; } }
  }, { schemaSetup: true });
  let found;
  const read = gateway.byUuid(uuid).then(value => { found = value; });
  await settle(); t.mock.timers.tick(5_000); await settle(); t.mock.timers.tick(10_000); await read;
  assert.equal(found['db/id'], 9);
  assert.equal(queries, 3);
});

test('the ordinary gateway does not repeat timed-out reads', async () => {
  let queries = 0;
  const gateway = new LogseqGateway({ DB: { datascriptQuery: async () => { queries++; throw new Error('[deferred timeout] async call #1'); } } });
  await assert.rejects(gateway.pull(1), /deferred timeout/);
  assert.equal(queries, 1);
});
