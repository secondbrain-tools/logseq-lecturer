// Installing the schema into a new graph makes few round trips to Logseq and the same writes
// (change speed-up-the-plugin, todo.md P1). The real LogseqGateway runs against the SDK fixture.
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.window={__fixtureOptions:{}};
await import('./browser-fixture.js');
const {default:definition}=await import('../config/schema.js');
const {resolveSchema}=await import('../src/model.js');
const {LogseqGateway}=await import('../src/api.js');
const {SchemaInstaller}=await import('../src/installer.js');
const {MemoryStore}=await import('./mock-gateway.js');

const sdk=window.logseq,calls=[];
for(const area of ['App','DB','Editor'])for(const [name,fn] of Object.entries(sdk[area]))
  if(typeof fn==='function')sdk[area][name]=(...args)=>{calls.push(area+'.'+name+(name==='upsertBlockProperty'&&args[1]==='logseq.property.class/properties'?' (tag fields)':''));return fn(...args);};
const READS=new Set(['App.getCurrentGraph','App.checkCurrentIsDbGraph','DB.datascriptQuery','Editor.getProperty','Editor.getAllProperties','Editor.getAllTags','Editor.getTag']);
const schema=await resolveSchema(definition);
const gateway=new LogseqGateway(sdk),setupGateway=new LogseqGateway(sdk,{schemaSetup:true});
const installer=new SchemaInstaller(gateway,schema,new MemoryStore(),()=>{},{setupGateway});
const count=list=>list.reduce((m,name)=>(m[name]=(m[name]??0)+1,m),{});

test('a first install reads in batches and keeps every write',async()=>{
  await installer.preview('ll.');
  calls.length=0;
  const result=await installer.install('ll.');
  assert.equal(result.verification.ok,true);
  const reads=calls.filter(c=>READS.has(c)),writes=calls.filter(c=>!READS.has(c)),byName=count(calls);
  console.log(JSON.stringify({total:calls.length,reads:reads.length,writes:writes.length,byName}));
  const choices=installer.schema.properties.reduce((n,p)=>n+(p.choices?.length??0),0);
  assert.equal(byName['Editor.createTag'],installer.schema.tags.length);
  assert.equal(byName['Editor.upsertProperty'],installer.schema.properties.length);
  assert.equal(byName['Editor.insertBlock'],choices);
  // Logseq 2.0.2 rejects addTagProperty for these tags, so a link per field was one write each
  // (431 links); the fields of a tag are now linked with one write of its relation.
  assert.equal(byName['Editor.addTagProperty'],undefined);
  assert.ok(byName['Editor.upsertBlockProperty (tag fields)']<=installer.schema.tags.length,'tag field writes '+byName['Editor.upsertBlockProperty (tag fields)']);
  // Before this change: 12704 reads, 6305 of them graph checks, for 2127 writes (6 reads per write).
  assert.ok(reads.length<=2.5*writes.length,`${reads.length} reads for ${writes.length} writes`);
  // At most one graph confirmation per write: two checks with no host call between them are one.
  assert.ok(byName['App.getCurrentGraph']<=writes.length,'graph reads '+byName['App.getCurrentGraph']);
});

test('a second install writes nothing',async()=>{
  calls.length=0;
  const result=await installer.install('ll.');
  assert.equal(result.verification.ok,true);
  assert.deepEqual(calls.filter(c=>!READS.has(c)),[]);
});
