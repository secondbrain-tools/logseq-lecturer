import test from 'node:test';
import assert from 'node:assert/strict';
import definition from '../config/schema.js';
import { resolveSchema, entityId, entityTitle, entityIdent } from '../src/model.js';
import { SchemaInstaller } from '../src/installer.js';
import { LogseqGateway } from '../src/api.js';
import { MemoryGateway, MemoryStore } from './mock-gateway.js';
async function setup() { const schema = await resolveSchema(definition), gateway = new MemoryGateway(), store = new MemoryStore(); return {schema,gateway,store,installer:new SchemaInstaller(gateway,schema,store)}; }

test('preview is read-only and install creates native hierarchy and choices', async () => {
  const {installer,gateway,schema} = await setup(); const preview = await installer.preview('ll.');
  assert.ok(preview.changes.length > 30); assert.equal(gateway.writes.length,0);
  const result = await installer.install('ll.'); assert.equal(result.inventory.tags.size,22);
  assert.equal(result.inventory.properties.size,schema.properties.length-1);
  assert.ok((await gateway.parentEdges()).length > 10);
  assert.equal((await installer.preview('ll.')).changes.length,0);
});
test('install progress counts completed phases and identifies the tag whose fields are attached', async () => {
  const { installer } = await setup();
  const progress = [];
  const result = await installer.install('ll.', { onProgress: update => progress.push(update) });
  assert.ok(result.verification.ok);
  const total = progress[0].total;
  assert.equal(total, 7);
  assert.equal(progress[0].completed, 0);
  assert.deepEqual([...new Set(progress.map(update => update.completed))],
    Array.from({ length: total }, (_, index) => index));
  const attachment = progress.find(update => /^Attach \d+ fields?: #ll\./.test(update.detail));
  assert.equal(attachment.phase, 'Link tags and fields');
  assert.equal(attachment.completed, 3);
  assert.equal(progress.at(-1).phase, 'Verify the stored schema');
  assert.equal(progress.at(-1).completed, total - 1);
});
test('Setup operations use the configured gateway while shared inventory uses the ordinary gateway', async () => {
  const { gateway: setupGateway, schema, store } = await setup();
  const schemaDefinitions = setupGateway.schemaDefinitions.bind(setupGateway);
  let setupReads = 0, ordinaryReads = 0;
  setupGateway.schemaDefinitions = (...args) => {
    setupReads++;
    return schemaDefinitions(...args);
  };
  const gateway = Object.create(setupGateway);
  gateway.schemaDefinitions = (...args) => {
    ordinaryReads++;
    return schemaDefinitions(...args);
  };
  gateway.addTagProperty = () => assert.fail('Setup attachment used the ordinary gateway');
  gateway.addTagProperties = () => assert.fail('Setup attachment used the ordinary gateway');
  const installer = new SchemaInstaller(gateway, schema, store, undefined, { setupGateway });
  await installer.inventory();
  await installer.preview('ll.');
  assert.equal(setupGateway.writes.length, 0);
  assert.ok((await installer.install('ll.')).verification.ok);
  assert.ok((await installer.verify()).ok);
  assert.equal(setupReads, 4);
  assert.equal(ordinaryReads, 1);
});
test('repeated installation creates no duplicate schema objects', async () => {
  const {installer,gateway} = await setup(); await installer.install('ll.'); const count = gateway.entities.size;
  await installer.install('ll.'); assert.equal(gateway.entities.size,count);
  assert.equal(gateway.writes.filter(x => x === 'create-tag').length,22);
});
test('prefix change renames existing tags without changing UUIDs', async () => {
  const {installer} = await setup(); const first = await installer.install('ll.'); const slide = first.inventory.tags.get('slide');
  const second = await installer.install('pub.'); assert.equal(second.inventory.tags.get('slide')['block/uuid'],slide['block/uuid']);
  assert.equal(entityTitle(second.inventory.tags.get('slide')),'pub.Slide');
});
test('manually renamed tags stay renamed over multiple updates', async () => {
  const {installer,gateway} = await setup(); const first = await installer.install('ll.');
  gateway.get(first.inventory.tags.get('slide'))['block/title'] = 'My custom slide';
  await installer.install('ll.'); await installer.install('pub.');
  assert.equal(entityTitle((await installer.inventory()).tags.get('slide')),'My custom slide');
  await installer.install('pub.',{resetNames:true});
  assert.equal(entityTitle((await installer.inventory()).tags.get('slide')),'pub.Slide');
});
test('same-name foreign tag collision fails before any mutation', async () => {
  const {installer,gateway} = await setup(); gateway.insert({kind:'tag','block/title':'ll.Slide','db/ident':'user.class/Slide'});
  await assert.rejects(installer.install('ll.'),/already exists/); assert.equal(gateway.writes.length,0);
});
test('foreign entity with reserved UUID cannot be adopted', async () => {
  const {installer,gateway,schema} = await setup(); gateway.insert({kind:'tag','block/uuid':schema.tags[0].uuid,'block/title':'ll.Node','db/ident':'plugin.class._api/Node'});
  await assert.rejects(installer.install('ll.'),/not owned/); assert.equal(gateway.writes.length,0);
});
test('reserved UUID collision with non-tag node is blocked', async () => {
  const {installer,gateway,schema} = await setup(); gateway.insert({'block/uuid':schema.tags[0].uuid,'block/title':'User content'});
  await assert.rejects(installer.install('ll.'),/non-tag/); assert.equal(gateway.writes.length,0);
});
test('incompatible datatype or cardinality is not silently changed', async () => {
  const {installer,gateway} = await setup(); const r = await installer.install('ll.');
  gateway.get(r.inventory.properties.get('slide_layout'))['logseq.property/type'] = 'number';
  const before = gateway.writes.length;
  await assert.rejects(installer.install('ll.'),/migration required/); assert.equal(gateway.writes.length,before);
});
test('node restriction changes fail during preflight, not after writes', async () => {
  const {installer,gateway} = await setup(); const r = await installer.install('ll.');
  gateway.get(r.inventory.properties.get('design_profile'))['logseq.property/classes'] = [entityId(r.inventory.tags.get('slide'))];
  const before = gateway.writes.length; await assert.rejects(installer.install('ll.'),/Node restriction differs/); assert.equal(gateway.writes.length,before);
});
test('used tag prevents any uninstall write', async () => {
  const {installer,gateway} = await setup(); const r = await installer.install('ll.');
  gateway.insert({'block/title':'My slide','block/tags':[entityId(r.inventory.tags.get('slide'))]});
  const before = gateway.writes.length; await assert.rejects(installer.uninstall('UNINSTALL'),/Uninstall refused/); assert.equal(gateway.writes.length,before);
});
test('remaining property values block uninstall even after tags were removed', async () => {
  const {installer,gateway} = await setup(); const r = await installer.install('ll.');
  const p = r.inventory.properties.get('reveal_step'); gateway.insert({'block/title':'Untagged content',[entityIdent(p)]:2});
  assert.ok((await installer.previewUninstall()).blockers.some(b => b.includes('Property data')));
  await assert.rejects(installer.uninstall('UNINSTALL'),/Property data/);
});
test('custom notes on schema pages block deletion', async () => {
  const {installer,gateway} = await setup(); const r = await installer.install('ll.');
  gateway.insert({'block/title':'My schema notes','block/parent':entityId(r.inventory.tags.get('slide'))});
  await assert.rejects(installer.uninstall('UNINSTALL'),/User content/);
});
test('custom choices on owned property block uninstall', async () => {
  const {installer,gateway} = await setup(); const r = await installer.install('ll.');
  const p = r.inventory.properties.get('slide_layout'); gateway.insert({'block/title':'Custom layout','block/parent':entityId(p),'block/closed-value-property':[entityId(p)]});
  await assert.rejects(installer.uninstall('UNINSTALL'),/Unmanaged choice/);
});
test('external tag inheriting from a Lecturer tag blocks deletion', async () => {
  const {installer,gateway} = await setup(); const r = await installer.install('ll.');
  gateway.insert({kind:'tag','block/title':'Custom','db/ident':'user.class/Custom','logseq.property.class/extends':[entityId(r.inventory.tags.get('block'))]});
  await assert.rejects(installer.uninstall('UNINSTALL'),/External reference/);
});
test('unused schema can be removed and installed again with stable UUIDs', async () => {
  const {installer,gateway,store} = await setup(); const first = await installer.install('ll.');
  await assert.rejects(installer.uninstall('yes'),/Type UNINSTALL/);
  assert.equal((await installer.previewUninstall()).blockers.length,0);
  await installer.uninstall('UNINSTALL'); assert.equal(gateway.entities.size,0); assert.equal(store.get(gateway.token).phase,'uninstalled');
  const next = await installer.install('ll.'); assert.equal(next.inventory.tags.get('slide')['block/uuid'], first.inventory.tags.get('slide')['block/uuid']);
});
test('graph switch after first write stops subsequent mutation and preserves progress state', async () => {
  const {installer,gateway,store} = await setup(); gateway.afterWrite = () => { gateway.token = 'different_graph'; installer.graphChanged(); };
  await assert.rejects(installer.install('ll.'),/Graph changed/);
  assert.equal(gateway.writes.length,1); assert.equal(store.get('logseq_db_test').phase,'failed');
});
test('file graph is rejected without writes', async () => {
  const {installer,gateway} = await setup(); gateway.db = false;
  await assert.rejects(installer.install('ll.'),/DB graph/); assert.equal(gateway.writes.length,0);
});
test('interrupted choice creation is recoverable on next installation', async () => {
  const {installer,gateway} = await setup();
  const original = gateway.registerChoices.bind(gateway); let fail = true;
  gateway.registerChoices = async (...args) => { if(fail) { fail=false; throw new Error('simulated interruption'); } return original(...args); };
  await assert.rejects(installer.install('ll.'),/simulated interruption/);
  await installer.install('ll.'); assert.equal((await installer.preview('ll.')).changes.length,0);
});
test('timed-out property read-back checkpoints the failure and the next install reuses the write', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { installer, gateway, schema, store } = await setup();
  const firstProperty = schema.properties[0];
  const createProperty = gateway.createProperty.bind(gateway);
  let readCount = 0, startReadback, finishReadback;
  const started = new Promise(resolve => { startReadback = resolve; });
  const hostAdapter = new LogseqGateway({
    Editor: {
      upsertProperty: async () => createProperty(firstProperty),
      getProperty: async key => gateway.property(key)
    },
    DB: {
      datascriptQuery: async () => {
        readCount++;
        return new Promise(resolve => {
          finishReadback = resolve;
          startReadback();
        });
      }
    }
  }, { readRetryDelaysMs: [] });
  gateway.createProperty = property => property === firstProperty
    ? hostAdapter.createProperty(property)
    : createProperty(property);

  const install = assert.rejects(installer.install('ll.'), error => {
    assert.match(error.message, /Run Preview changes before retrying/);
    assert.match(error.message, /30000 ms/);
    assert.ok(error.message.includes(firstProperty.apiKey));
    return true;
  });
  await started;
  t.mock.timers.tick(30_000);
  await install;
  const property = await gateway.property(firstProperty.apiKey);
  assert.equal(store.get(gateway.token).phase, 'failed');
  assert.ok(store.get(gateway.token).lastStep.includes(firstProperty.apiKey));
  assert.equal(gateway.writes.at(-1), 'create-property');
  assert.equal(gateway.writes.filter(write => write === 'create-property').length, 1);
  finishReadback([[property]]);
  assert.ok(!(await installer.preview('ll.')).changes.some(
    change => change.action === 'create-property' && change.key === firstProperty.key
  ));
  const result = await installer.install('ll.');
  assert.equal(result.verification.ok, true);
  assert.equal(entityId(result.inventory.properties.get(firstProperty.key)), entityId(property));
  assert.equal(readCount, 1);
});
test('host-retained entities prevent a false successful uninstall report', async () => {
  const {installer,gateway,store} = await setup(); await installer.install('ll.');
  gateway.removeChoice = async () => { gateway.written('retained-choice'); };
  await assert.rejects(installer.uninstall('UNINSTALL'),/Logseq retained/);
  assert.equal(store.get(gateway.token).phase,'uninstalling');
  const retry = await installer.previewUninstall(); assert.ok(retry.blockers.some(x => x.includes('Residual entity')));
});
test('simultaneous schema operations are refused', async () => {
  const {installer} = await setup(); let release;
  const wait = new Promise(resolve => {release=resolve;});
  const first = installer.exclusive(()=>wait);
  await assert.rejects(installer.install('ll.'),/Another Lecturer operation/);
  release(); await first;
});
test('query preflight failure occurs before any tag/property creation',async()=>{
  const {installer,gateway}=await setup();gateway.checkQueryContract=async()=>{throw new Error('query contract failed');};
  await assert.rejects(installer.install('ll.'),/query contract failed/);assert.equal(gateway.writes.length,0);
});
test('successful install rereads all stored associations and counts them',async()=>{
  const {installer,schema}=await setup();const result=await installer.install('ll.');
  assert.equal(result.verification.ok,true);
  assert.deepEqual(result.verification.counts,result.verification.expected);
  assert.equal(result.verification.counts.tagProperties,installer.schema.tags.reduce((n,t)=>n+t.properties.length,0));
});
test('silent addTagProperties failure is caught; installed phase is not saved',async()=>{
  const {installer,gateway,store}=await setup();gateway.addTagProperties=async()=>null;
  await assert.rejects(installer.install('ll.'),/Missing tag-property assignment: ll.Lecture -> Outputs/);
  const state=store.get(gateway.token);assert.equal(state.phase,'failed');assert.match(state.lastError,/verification failed/);
});
test('silent Extends failure is caught by stored relationship verification',async()=>{
  const {installer,gateway}=await setup();gateway.addParent=async()=>null;
  await assert.rejects(installer.install('ll.'),/Missing Extends assignment/);
});
test('a choice error no longer leaves all created tags without attached fields',async()=>{
  const {installer,gateway,schema}=await setup();gateway.registerChoices=async()=>{throw new Error('choice failure');};
  await assert.rejects(installer.install('ll.'),/choice failure/);
  const inv=await installer.inventory();
  assert.equal(inv.tags.get('publication')['logseq.property.class/properties'].length,schema.tags.find(t=>t.key==='publication').properties.length);
});
test('silent native choice registration failure is reported by verification',async()=>{
  const {installer,gateway}=await setup();gateway.registerChoices=async()=>null;
  await assert.rejects(installer.install('ll.'),/Missing registered choice: Outputs/);
});
test('repair resumes a tags-only installation, preserving UUIDs and author data',async()=>{
  const {installer,gateway,schema}=await setup();
  for (const t of schema.tags) await gateway.createTag('ll.'+t.name,t.uuid);
  const slide=await gateway.tag(schema.tags.find(t=>t.key==='slide').uuid);
  const user=gateway.insert({'block/title':'Keep this slide','block/tags':[entityId(slide)]});
  const oldId=entityId(slide), oldUuid=slide['block/uuid'];
  const result=await installer.install('ll.');
  assert.equal(entityId(result.inventory.tags.get('slide')),oldId);assert.equal(result.inventory.tags.get('slide')['block/uuid'],oldUuid);
  assert.equal(gateway.get(user)['block/title'],'Keep this slide');assert.deepEqual(gateway.get(user)['block/tags'],[oldId]);
  assert.equal(gateway.writes.filter(x=>x==='create-tag').length,25);assert.equal(result.verification.ok,true);
});
test('Verify stored schema is read-only and reports missing assignments',async()=>{
  const {installer,gateway,schema}=await setup();const result=await installer.install('ll.');
  gateway.get(result.inventory.tags.get('publication'))['logseq.property.class/properties']=[];
  const before=gateway.writes.length;const report=await installer.verify();
  assert.equal(report.ok,false);assert.equal(gateway.writes.length,before);
  assert.equal(report.problems.filter(s=>s.includes('ll.Lecture ->')).length,schema.tags.find(t=>t.key==='publication').properties.length);
});
test('Preview lists missing tag-property edges after a partial install',async()=>{
  const {installer,gateway,schema}=await setup();const result=await installer.install('ll.');
  gateway.get(result.inventory.tags.get('publication'))['logseq.property.class/properties']=[];
  const plan=await installer.preview('ll.');
  assert.equal(plan.changes.filter(c=>c.action==='add-tag-property'&&c.key==='publication').length,schema.tags.find(t=>t.key==='publication').properties.length);
});
test('schema-v2 retirement removes only legacy tag links and preserves actual old field data',async()=>{
  const {installer,gateway}=await setup();const r=await installer.install('ll.');
  const tag=r.inventory.tags.get('slide'),old=r.inventory.properties.get('presentation_visibility');
  gateway.addRef(tag,'logseq.property.class/properties',old);
  const n=gateway.insert({'block/title':'Do not change',[entityIdent(old)]:'show'});
  await installer.install('ll.');assert.equal(gateway.get(n)[entityIdent(old)],'show');
  assert.ok(!gateway.get(tag)['logseq.property.class/properties'].includes(entityId(old)));
});
test('a short-label collision is reported while keeping the existing property identity',async()=>{
  const {installer,gateway}=await setup();const r=await installer.install('ll.');const e=gateway.get(r.inventory.properties.get('outputs'));e['block/title']='logseq_lecturer_outputs';
  gateway.insert({kind:'property','block/title':'Outputs','db/ident':'user.property/outputs'});
  const plan=await installer.preview('ll.');assert.ok(plan.notes.some(n=>n.includes('label collision')));
  await installer.install('ll.');assert.equal(e['block/title'],'logseq_lecturer_outputs');
});

test('removing Additional Lecturer properties retires tag links and preserves stored data', async () => {
  const {schema,gateway,store,installer} = await setup();
  const old = structuredClone(schema);
  const affected = ['publication','slide','block','design-profile'];
  for (const tag of old.tags) if (affected.includes(tag.key)) tag.properties.push('legacy_properties');
  old.retiredAssociations = old.retiredAssociations.map(item => ({...item,properties:item.properties.filter(key=>key!=='legacy_properties')}));
  await new SchemaInstaller(gateway,old,store).install('ll.');
  const property = await gateway.property('logseq_lecturer_legacy_properties');
  const stored = gateway.insert({'block/title':'Existing content',[entityIdent(property)]:'custom:: retained'});
  const preview = await installer.preview('ll.');
  assert.equal(preview.changes.filter(c=>c.action==='retire-tag-field'&&c.title.includes('legacy_properties')).length,4);
  await installer.install('ll.');
  assert.equal((await gateway.property('logseq_lecturer_legacy_properties'))['block/uuid'],property['block/uuid']);
  assert.equal(gateway.get(stored)[entityIdent(property)],'custom:: retained');
  for (const key of affected) {
    const tag = await gateway.tag(schema.tags.find(t=>t.key===key).uuid);
    assert.ok(!tag['logseq.property.class/properties'].includes(entityId(property)));
  }
  assert.equal((await installer.preview('ll.')).changes.length,0);
});

test('native compact display previews and persists hide-empty for every Lecturer field without changing content',async()=>{
 const {installer,gateway,schema}=await setup();await installer.install('ll.');
 const prop=await gateway.property('logseq_lecturer_slide_layout');gateway.get(prop)['logseq.property/hide-empty-value']=false;
 const content=gateway.insert({'block/title':'Keep all values',[entityIdent(prop)]:'saved layout'});
 const before=structuredClone(content),writes=gateway.writes.length;
 const preview=await installer.preview('ll.',{hideEmptyFields:true});assert.ok(preview.changes.some(c=>c.key==='slide_layout'&&c.action==='configure-empty-display'));assert.equal(gateway.writes.length,writes);
 const result=await installer.install('ll.',{hideEmptyFields:true});
 for(const p of installer.schema.properties)assert.equal(result.inventory.properties.get(p.key)['logseq.property/hide-empty-value'],true,p.key);
 assert.deepEqual(content,before);assert.equal((await installer.preview('ll.',{hideEmptyFields:true})).changes.length,0);
});
test('a newly created native property with host-initialized false still receives managed hide-empty',async()=>{
 const {installer,gateway}=await setup(),create=gateway.createProperty.bind(gateway);
 gateway.createProperty=async p=>{const property=await create(p);gateway.get(property)['logseq.property/hide-empty-value']=false;return {...property,'logseq.property/hide-empty-value':false};};
 const result=await installer.install('ll.');assert.equal(result.inventory.properties.get('media_width')['logseq.property/hide-empty-value'],true);
});

test('display-only recovery skips confirmed fields and avoids global catalogues and choices',async()=>{
 const {installer,gateway,schema,store}=await setup();await installer.install('ll.',{hideEmptyFields:true});
 const prop=await gateway.property('logseq_lecturer_position');gateway.get(prop)['logseq.property/hide-empty-value']=false;
 const content=gateway.insert({'block/title':'Keep this content',[entityIdent(prop)]:'top: 0'}),before=structuredClone(content);
 let batches=0,writes=0;const pull=gateway.pullMany.bind(gateway),write=gateway.writeHideEmpty.bind(gateway);
 gateway.pullMany=async ids=>{batches++;assert.ok(ids.length<=12);return pull(ids);};gateway.writeHideEmpty=async(...args)=>{writes++;return write(...args);};
 for(const name of ['allProperties','allTags','choicesForProperties','registerChoices','tag','property','byUuid'])gateway[name]=async()=>{throw new Error('Unnecessary read/write: '+name);};
 const result=await installer.configureEmptyDisplay();assert.equal(result.total,installer.schema.properties.length);assert.equal(result.sent,1);assert.equal(writes,1);assert.equal(batches,2);assert.deepEqual(content,before);
 assert.equal(store.get(gateway.token).emptyDisplay.phase,'complete');
 const again=await installer.configureEmptyDisplay();assert.equal(again.sent,0);assert.equal(writes,1);
});
test('failed bulk verification does not replay writes; explicit resume reads actual state',async()=>{
 const {installer,gateway,store}=await setup();await installer.install('ll.',{hideEmptyFields:true});
 const property=await gateway.property('logseq_lecturer_position');gateway.get(property)['logseq.property/hide-empty-value']=false;
 const pull=gateway.pullMany.bind(gateway);let reads=0,writes=0;const write=gateway.writeHideEmpty.bind(gateway);
 gateway.writeHideEmpty=async(...args)=>{writes++;return write(...args);};
 gateway.pullMany=async ids=>{if(++reads===2)throw new Error('DB.datascriptQuery did not respond within 8000 ms');return pull(ids);};
 await assert.rejects(installer.configureEmptyDisplay(),/writes acknowledged.*already configured fields will be skipped/s);assert.equal(writes,1);assert.equal(store.get(gateway.token).emptyDisplay.phase,'failed');
 gateway.pullMany=pull;const resumed=await installer.configureEmptyDisplay();assert.equal(resumed.sent,0);assert.equal(writes,1);
});
test('display-only operation stops on a graph change and preserves metadata in the other graph',async()=>{
 const {installer,gateway}=await setup();await installer.install('ll.',{hideEmptyFields:true});const property=await gateway.property('logseq_lecturer_position');gateway.get(property)['logseq.property/hide-empty-value']=false;
 const pull=gateway.pullMany.bind(gateway),write=gateway.writeHideEmpty.bind(gateway);let writes=0;
 gateway.pullMany=async ids=>{const nodes=await pull(ids);gateway.token='other-graph';return nodes;};gateway.writeHideEmpty=async(...args)=>{writes++;return write(...args);};
 await assert.rejects(installer.configureEmptyDisplay(),/Graph changed/);assert.equal(writes,0);
});
test('repeated installation reads the global property catalogue only twice when labels are unchanged',async()=>{
 const {installer,gateway}=await setup();await installer.install('ll.');let count=0;const all=gateway.allProperties.bind(gateway);gateway.allProperties=async()=>{count++;return all();};
 await installer.install('ll.');assert.equal(count,2);
});

test('installed checkpoint records the schema fingerprint only after stored verification', async () => {
  const schema = await resolveSchema(definition), gateway = new MemoryGateway(), store = new MemoryStore();
  const installer = new SchemaInstaller(gateway, schema, store, () => {}, { fingerprint:'fp-1' });
  const result = await installer.install('ll.');
  const state = store.get(result.token);
  assert.equal(state.phase, 'installed');
  assert.equal(state.schemaFingerprint, 'fp-1');
  assert.equal(state.verifiedAt, state.installedAt);
});

test('a failed installation keeps its previous fingerprint and stays stopped after a verify', async () => {
  const schema = await resolveSchema(definition), gateway = new MemoryGateway(), store = new MemoryStore();
  const first = new SchemaInstaller(gateway, schema, store, () => {}, { fingerprint:'fp-1' });
  const r = await first.install('ll.');
  gateway.get(r.inventory.properties.get('slide_layout'))['logseq.property/type'] = 'number';
  const second = new SchemaInstaller(gateway, schema, store, () => {}, { fingerprint:'fp-2' });
  await assert.rejects(second.install('ll.'), /migration required/);
  assert.equal(store.get(r.token).schemaFingerprint, 'fp-1');
  await store.set(r.token, { ...store.get(r.token), phase:'failed', lastStep:'Attach fields' });
  gateway.get(r.inventory.properties.get('slide_layout'))['logseq.property/type'] = schema.properties.find(p => p.key === 'slide_layout').type;
  assert.ok((await second.verify()).ok);
  assert.equal(store.get(r.token).phase, 'failed');
  assert.equal(store.get(r.token).schemaFingerprint, 'fp-1');
});

test('a successful verification records the current fingerprint for an earlier checkpoint', async () => {
  const schema = await resolveSchema(definition), gateway = new MemoryGateway(), store = new MemoryStore();
  const r = await new SchemaInstaller(gateway, schema, store).install('ll.');
  assert.equal(store.get(r.token).schemaFingerprint, undefined);
  const writes = gateway.writes.length;
  const installer = new SchemaInstaller(gateway, schema, store, () => {}, { fingerprint:'fp-3' });
  assert.ok((await installer.verify()).ok);
  assert.equal(gateway.writes.length, writes, 'verification writes no graph data');
  assert.equal(store.get(r.token).schemaFingerprint, 'fp-3');
  assert.equal(store.get(r.token).phase, 'installed');
  assert.ok(store.get(r.token).verifiedAt);
});

test('preview returns structured conflict and note details next to the report strings', async () => {
  const {installer,gateway} = await setup();
  gateway.insert({kind:'tag','block/title':'ll.Slide','db/ident':'user.class/Slide'});
  const plan = await installer.preview('ll.');
  assert.equal(plan.conflicts.length, plan.conflictDetails.length);
  assert.deepEqual(plan.conflictDetails.find(d => d.kind === 'tag-title-taken'), { kind:'tag-title-taken', title:'ll.Slide' });
  assert.ok(plan.conflicts.includes('Tag title already exists: ll.Slide'));
  assert.equal(plan.notes.length, plan.noteDetails.length);
});

test('preview reports a property shape conflict with the field label', async () => {
  const {installer,gateway,schema} = await setup(); const r = await installer.install('ll.');
  gateway.get(r.inventory.properties.get('slide_layout'))['logseq.property/type'] = 'number';
  const plan = await installer.preview('ll.');
  const label = schema.properties.find(p => p.key === 'slide_layout').label;
  assert.deepEqual(plan.conflictDetails, [{ kind:'property-shape', title:label }]);
});

test('preserved custom tag titles are reported as notes with details', async () => {
  const {installer,gateway} = await setup(); const r = await installer.install('ll.');
  gateway.get(r.inventory.tags.get('slide'))['block/title'] = 'My slide';
  const plan = await installer.preview('ll.');
  assert.deepEqual(plan.noteDetails.filter(d => d.kind === 'tag-title-kept'), [{ kind:'tag-title-kept', title:'My slide' }]);
});

test('an update stopped by a read-back deadline leaves a stopped Setup status and the previous fingerprint', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { deriveSetupStatus } = await import('../src/setup-status.js');
  const schema = await resolveSchema(definition), gateway = new MemoryGateway(), store = new MemoryStore();
  const reduced = { ...schema, properties:schema.properties.slice(1), tags:schema.tags.map(tag => ({ ...tag, properties:tag.properties.filter(key => key !== schema.properties[0].key) })) };
  await new SchemaInstaller(gateway, reduced, store, () => {}, { fingerprint:'fp-old' }).install('ll.');
  const firstProperty = schema.properties[0];
  const createProperty = gateway.createProperty.bind(gateway);
  let startReadback;
  const started = new Promise(resolve => { startReadback = resolve; });
  const hostAdapter = new LogseqGateway({
    Editor: { upsertProperty: async () => createProperty(firstProperty), getProperty: async key => gateway.property(key) },
    DB: { datascriptQuery: async () => new Promise(() => startReadback()) }
  }, { readRetryDelaysMs: [] });
  gateway.createProperty = property => property === firstProperty ? hostAdapter.createProperty(property) : createProperty(property);
  const installer = new SchemaInstaller(gateway, schema, store, () => {}, { fingerprint:'fp-new' });
  const install = assert.rejects(installer.install('ll.'), /30000 ms/);
  await started;
  t.mock.timers.tick(30_000);
  await install;
  const checkpoint = store.get(gateway.token);
  assert.equal(checkpoint.phase, 'failed');
  assert.equal(checkpoint.schemaFingerprint, 'fp-old');
  const status = deriveSetupStatus({ checkpoint, fingerprint:'fp-new' });
  assert.equal(status.kind, 'stopped');
  assert.ok(status.lastStep.includes(firstProperty.apiKey));
  assert.equal(status.primary.label, 'Review changes');
});

test('a preview that fails on a query deadline writes nothing and leaves the checkpoint unchanged', async () => {
  const schema = await resolveSchema(definition), gateway = new MemoryGateway(), store = new MemoryStore();
  await new SchemaInstaller(gateway, schema, store, () => {}, { fingerprint:'fp-old' }).install('ll.');
  const before = structuredClone(store.get(gateway.token)), writes = gateway.writes.length;
  gateway.allTags = async () => { throw new Error('DB.datascriptQuery did not answer within 30000 ms'); };
  const installer = new SchemaInstaller(gateway, schema, store, () => {}, { fingerprint:'fp-new' });
  await assert.rejects(installer.preview('ll.'), /30000 ms/);
  assert.equal(gateway.writes.length, writes);
  assert.deepEqual(store.get(gateway.token), before);
  assert.equal(installer.busy, false, 'a failed review releases the operation lock');
});

test('fresh installation omits obsolete block types and keeps the two Tone rows in order', async()=>{
  const {schema,installer}=await setup();
  const {inventory}=await installer.install('ll.');
  for(const key of ['callout','question','exercise'])assert.equal(inventory.tags.has(key),false);
  assert.equal(inventory.properties.has('callout_kind'),false);
  for(const p of schema.properties.filter(p=>['tone','document_tone','presentation_tone','default_block_tone'].includes(p.key))){
    assert.deepEqual(p.choices.filter(c=>inventory.choices.has(c.uuid)).map(c=>c.key),
      'neutral info success warning danger important tip question exercise solution definition example summary'.split(' '));
  }
  for(const p of schema.properties.filter(p=>['view','presentation_view','document_view'].includes(p.key))){
    for(const c of p.choices)assert.equal(inventory.choices.has(c.uuid),!c.legacy);
  }
});

test('Setup upgrades the former Publication tags without a checkpoint or page edits', async () => {
  const {installer,gateway,schema} = await setup();
  const legacy = structuredClone(schema);
  legacy.tags.find(t=>t.key==='publication').name = 'Publication';
  legacy.tags.find(t=>t.key==='publication-group').name = 'PublicationGroup';
  for (const key of ['contents_scope','bibliography_scope']) {
    const choice = legacy.properties.find(p=>p.key===key).choices.find(c=>c.key==='publication');
    choice.label = choice.previousLabels[0];
  }
  const {inventory} = await new SchemaInstaller(gateway,legacy,new MemoryStore()).install('course.');
  const tag = inventory.tags.get('publication'), group = inventory.tags.get('publication-group');
  const page = gateway.insert({'block/title':'Publication history','block/tags':[entityId(tag)]});
  const before = structuredClone(page), writes = gateway.writes.length;
  const preview = await installer.preview('course.');
  assert.deepEqual(preview.changes.filter(c=>c.action==='rename-tag').map(c=>c.title),
    ['course.Lecture','course.LectureGroup']);
  assert.equal(gateway.writes.length,writes);
  const result = await installer.install('course.');
  assert.equal(entityTitle(gateway.get(tag)),'course.Lecture');
  assert.equal(entityTitle(gateway.get(group)),'course.LectureGroup');
  assert.deepEqual(gateway.get(page),before);
  for (const key of ['contents_scope','bibliography_scope']) {
    const choice = schema.properties.find(p=>p.key===key).choices.find(c=>c.key==='publication');
    assert.equal(entityTitle(result.inventory.choices.get(choice.uuid)),choice.label);
  }
  assert.equal((await installer.preview('course.')).changes.length,0);
});

test('Lecture rename preserves a custom title and blocks an occupied target', async () => {
  const {installer,gateway,schema} = await setup();
  const uuid = schema.tags.find(t=>t.key==='publication').uuid;
  const tag = await gateway.createTag('My Publication',uuid);
  assert.ok((await installer.preview('ll.')).notes.some(n=>n.includes('My Publication')));
  await gateway.renameTag(tag,'ll.Publication');
  gateway.insert({kind:'tag','block/title':'ll.lecture','db/ident':'user.class/lecture'});
  const writes = gateway.writes.length;
  await assert.rejects(installer.install('ll.'),/already exists: ll.Lecture/);
  assert.equal(gateway.writes.length,writes);
});
