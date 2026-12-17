import test from 'node:test';
import assert from 'node:assert/strict';
import definition from '../config/schema.js';
import {resolveSchema} from '../src/model.js';
import {normalizeSourceRecord,normalizeSourceRegistry,sourceRecordContract,SOURCE_VECTORS} from '../src/source-record-contract.js';
const schema=await resolveSchema(definition),contract=sourceRecordContract(schema);
const graph='00000000-0000-0000-0000-000000000001',uuid='00000000-0000-0000-0000-000000000002';
const base={graphUuid:graph,uuid,title:'A record',type:'misc'};
test('M1-02 exported vectors validate required metadata and partial calendar dates',()=>{
  for(const v of SOURCE_VECTORS){const run=()=>normalizeSourceRecord(v.input,graph);if(v.error)assert.throws(run,new RegExp(v.error));else assert.deepEqual(run().issued,v.expectedIssued);}
  assert.equal(contract.fields.length,21);
  assert.equal(contract.sourceTag.key,'source');assert.equal(contract.contributorTag.key,'source-contributor');
  assert.deepEqual(contract.fields.find(f=>f.key==='source_type').choices.map(c=>c.key),['article','book','chapter','proceedings','webpage','misc']);
  assert.equal(schema.properties.find(p=>p.key==='block_type').choices.some(c=>c.key==='source'),false);
});
test('M1-02 contributor roles and nonalphabetical native order remain separate',()=>{
  const contributor=(n,role,data)=>({uuid:`00000000-0000-0000-0000-${String(n).padStart(12,'0')}`,role,...data});
  const input={...base,contributors:[contributor(3,'author',{family:'Zeta',given:'Zed'}),contributor(4,'editor',{family:'Omega'}),contributor(5,'author',{organization:'Research Group'}),contributor(6,'author',{family:'Alpha',given:'Ada'})]};
  const before=structuredClone(input),out=normalizeSourceRecord(input,graph);
  assert.deepEqual(out.authors.map(c=>c.family??c.organization),['Zeta','Research Group','Alpha']);assert.deepEqual(out.editors.map(c=>c.family),['Omega']);
  assert.deepEqual(input,before);
  assert.throws(()=>normalizeSourceRecord({...base,contributors:[contributor(7,'author',{family:'Person',organization:'Group'})]},graph),/SOURCE_CONTRIBUTOR_INVALID/);
});
test('M1-02 keys survive renames, repeated citations deduplicate, authored/derived collisions fail',()=>{
  const first=normalizeSourceRecord(base,graph),renamed=normalizeSourceRecord({...base,title:'Renamed'},graph);
  assert.equal(first.citationKey,renamed.citationKey);assert.equal(normalizeSourceRegistry([base,base],graph).length,1);
  const other={...base,uuid:'00000000-0000-0000-0000-000000000003',citation_key:first.citationKey};
  assert.throws(()=>normalizeSourceRegistry([base,other],graph),/SOURCE_KEY_COLLISION/);
  assert.throws(()=>normalizeSourceRegistry([{...base,citation_key:'same'},{...other,citation_key:'same'}],graph),/SOURCE_KEY_COLLISION/);
  assert.throws(()=>normalizeSourceRegistry([{...base,graphUuid:other.uuid}],graph),/SOURCE_GRAPH_MISMATCH/);
  assert.deepEqual(first.warnings,['SOURCE_ANONYMOUS']);
});
