import test from 'node:test';
import assert from 'node:assert/strict';
import schema from '../config/schema.js';
import {retiredInputDiagnostics} from '../src/authoring-scope.js';
import {availableChoices} from '../src/field-ui.js';
import {validateAuthoringValue} from '../src/authoring-contract.js';
import {validateDefaultSettings} from '../src/default-settings.js';
const field=key=>schema.properties.find(p=>p.key===key);
test('M1-06 retired fields and values are diagnosed without conversion or erasure',()=>{
 const values={callout_kind:'warning',legacy_properties:'p.view:: card',presentation_visibility:'hide',view:'support'};
 const before=structuredClone(values),out=retiredInputDiagnostics(schema,['callout'],values);
 assert.ok(out.some(d=>d.code==='RETIRED_NATIVE_TYPE'));assert.ok(out.some(d=>d.key==='legacy_properties'));
 assert.ok(out.some(d=>d.code==='RETIRED_NATIVE_CHOICE'&&d.choice==='support'));assert.deepEqual(values,before);
 for(const key of schema.authoring.retiredInputPolicy.fields)assert.equal(field(key).deprecated,true);
 assert.throws(()=>validateDefaultSettings(schema,{callout:{callout_kind:'warning'}}),/not configurable/);
});
test('refine-content-ribbons retires the presentation compatibility and chapter overview inputs without conversion',async()=>{
 const {resolveSchema}=await import('../src/model.js');const {authoringContract}=await import('../src/authoring-contract.js');
 const keys=['position','float_position','table_custom_classes','background_size','chapter_contents','chapter_contents_outputs',
  'chapter_contents_depth','chapter_contents_highlight','chapter_contents_image','chapter_contents_image_position'];
 const contract=authoringContract(await resolveSchema(schema));
 for(const key of keys){
  assert.ok(schema.authoring.retiredInputPolicy.fields.includes(key),key);
  const spec=contract.fields.find(f=>f.key===key);assert.equal(spec.semantics.status,'retired',key);
  // Identity and storage stay unchanged, so stored values remain readable and diagnosable.
  assert.equal(spec.apiKey,'logseq_lecturer_'+key,key);
 }
 const values={float_position:'top-right',position:'left: 2em',chapter_contents:true,chapter_contents_outputs:'both'};
 const before=structuredClone(values);
 assert.deepEqual(retiredInputDiagnostics(schema,['block'],values).map(d=>[d.code,d.key]).sort(),
  [['RETIRED_NATIVE_FIELD','chapter_contents'],['RETIRED_NATIVE_FIELD','chapter_contents_outputs'],['RETIRED_NATIVE_FIELD','float_position'],['RETIRED_NATIVE_FIELD','position']]);
 assert.deepEqual(values,before);
});
test('M1-06 legacy choices stay visible only when already stored, table identities remain nine choices',()=>{
 assert.ok(!availableChoices(field('view'),{block_type:'block'}).some(c=>c.legacy));
 assert.ok(availableChoices(field('view'),{block_type:'block'},'support').some(c=>c.key==='support'));
 assert.equal(field('view').choices.filter(c=>c.kinds?.includes('table')).length,9);
 for(const name of ['split-x','split-y','centered-stack'])assert.ok(field('slide_layout').choices.some(c=>c.key===name&&!c.legacy));
 assert.equal(field('default_slide_layout').export.target,'presentation');
});
test('M1-06 empty composition selections have nonempty native JSON encoding',()=>{
 for(const key of ['apps','plugins','plugins_add','plugins_remove','runtimes','runtimes_add','runtimes_remove']) {
  assert.doesNotThrow(()=>validateAuthoringValue(field(key),'[]'));
  assert.doesNotThrow(()=>validateAuthoringValue(field(key),'["revealjs"]'));
  for(const value of ['revealjs','["revealjs","revealjs"]','[1]','{}'])assert.throws(()=>validateAuthoringValue(field(key),value));
 }
});
