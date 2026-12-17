import test from 'node:test';
import assert from 'node:assert/strict';
import definition from '../config/schema.js';
import {resolveSchema} from '../src/model.js';
import {authoringContract,normalizeAuthoringValue,resolveDraftField,expandDraftSpacing,resolveDraftSpacing,draftFieldIsActive,validateAuthoringValue,completeLength} from '../src/authoring-contract.js';
import {validateDefaultValue} from '../src/default-settings.js';
const schema=await resolveSchema(definition),contract=authoringContract(schema);
const field=key=>contract.fields.find(f=>f.key===key);
test('M1-01 shared presence, precedence and spacing vectors run against exported draft',()=>{
  for(const vector of contract.vectors.normalization) {
    const run=()=>normalizeAuthoringValue(field(vector.field),vector.value,{present:vector.present??true});
    if(vector.error)assert.throws(run,new RegExp(vector.error));else assert.deepEqual(run(),vector.expected);
  }
  for(const v of contract.vectors.precedence)assert.deepEqual(resolveDraftField(contract,v.field,v.candidates),v.expected);
  for(const v of contract.vectors.spacing)assert.deepEqual(expandDraftSpacing(v.shorthand,v.sides),v.expected);
  assert.throws(()=>expandDraftSpacing('calc(1em + 2px)'),/NONPORTABLE_SPACING/);
  assert.throws(()=>expandDraftSpacing('-1pt',{},'padding'),/NONPORTABLE_SPACING/);
  const spacing=resolveDraftSpacing(contract,[{level:'design-profile',sides:{left:'3pt'}},{level:'local-target',shorthand:'1pt 2pt',sides:{top:'0'}}]);
  assert.deepEqual(spacing.left,{value:'2pt',provenance:'local-target'});
  assert.deepEqual(spacing.top,{value:'0',provenance:'local-target'});
  assert.deepEqual(resolveDraftField(contract,'view',[],{kind:'table'}),{state:'value',value:'table-plain',provenance:'lecturer'});
  assert.deepEqual(resolveDraftField(contract,'view',[],{kind:'group'}),{state:'value',value:'plain',provenance:'lecturer'});
});
test('M1-01 activation uses effective values, target and detected content without changing stored fields',()=>{
  const values={date_mode:'generation',publication_date:'2024-01-01',reveal_effect:'immediate',reveal_step:0};
  const before=structuredClone(values);
  assert.equal(draftFieldIsActive(contract,'publication_date',{target:'document',kind:'publication',values}),false);
  assert.equal(draftFieldIsActive(contract,'reveal_step',{target:'presentation',kind:'block',values}),false);
  assert.equal(draftFieldIsActive(contract,'reveal_step',{target:'presentation',kind:'block',values:{...values,reveal_effect:'fade-in'}}),true);
  assert.equal(draftFieldIsActive(contract,'slide_layout',{target:'document',kind:'slide'}),false);
  assert.equal(draftFieldIsActive(contract,'code_highlights',{target:'presentation',kind:'block',contentKinds:['image']}),false);
  assert.equal(draftFieldIsActive(contract,'code_highlights',{target:'presentation',kind:'block',contentKinds:['code']}),true);
  assert.deepEqual(values,before);
});
test('M1-01 all fields carry constraints, semantic activation, targets and separate defaults',()=>{
  assert.equal(contract.status,'frozen');assert.equal(contract.exportIntegration,'qualified');
  for(const f of contract.fields) {
    const p=schema.properties.find(p=>p.key===f.key);
    assert.ok(f.constraints&&f.semantics.activation&&f.semantics.defaults.effective,f.key);
    assert.ok(f.semantics.targets.length,f.key);
    if(p.ui.showWhen)assert.notDeepEqual(f.semantics.activation,{always:true},f.key);
    assert.deepEqual(f.constraints.nodeTags,p.nodeTags??[],f.key);
    assert.equal(f.constraints.min,p.min??null);assert.equal(f.constraints.max,p.max??null);
  }
  assert.deepEqual(field('slide_layout').semantics.targets,['presentation']);
  assert.deepEqual(field('document_layout').semantics.targets,['document']);
  assert.notEqual(field('layout_common').apiKey,field('slide_layout').apiKey);
  assert.equal(field('structure').nativeDefaultChoice,'chapters');
  assert.deepEqual(field('outputs').initialValues.publication,['presentation','document']);
  assert.deepEqual(field('view').semantics.defaultScopes,[]);
  assert.equal(field('block_type').semantics.status,'derived');
});
test('M1-01 explicit disabling is valid alone and rejected before authoring writes when mixed',()=>{
  const p=schema.properties.find(p=>p.key==='outputs');
  assert.doesNotThrow(()=>validateDefaultValue(p,['none']));
  assert.throws(()=>validateDefaultValue(p,['none','document']),/alone/);
  assert.throws(()=>validateAuthoringValue(p,['presentation','none']),/alone/);
  assert.deepEqual(normalizeAuthoringValue(field('outputs'),['none']).value,[]);
});
test('M1-01 dates, nodes and numeric values never use title or truthiness coercion',()=>{
  assert.throws(()=>normalizeAuthoringValue(field('page_break'),'false'),/BOOLEAN_REQUIRED/);
  assert.throws(()=>normalizeAuthoringValue(field('reveal_step'),'0'),/NUMBER_CONSTRAINT/);
  assert.throws(()=>normalizeAuthoringValue(field('outputs'),null),/EMPTY_NATIVE_VALUE/);
  const profile={uuid:'a6839e62-d70a-575c-bc62-5122391f40ae',tags:['design-profile']};
  assert.deepEqual(normalizeAuthoringValue(field('design_profile'),profile).value,profile);
  assert.throws(()=>normalizeAuthoringValue(field('transition'),'unknown'),/UNKNOWN_CHOICE/);
});

test('M1-07 explicit tracks remain active with a preset ratio, for both targets',()=>{
 for(const [prefix,target,layout] of [['','presentation','slide_layout'],['shared_','presentation','layout_common'],['document_','document','document_layout']]) {
  assert.equal(draftFieldIsActive(contract,prefix+'column_tracks',{target,kind:'group',values:{[layout]:'columns',[prefix+'layout_ratio']:'one-two'}}),true);
 }
});

test('a plain-number length is completed to em in every length field and validation is unchanged',()=>{
  const lengths=definition.properties.filter(p=>p.validation==='length');
  assert.equal(lengths.length,13);
  for(const spec of lengths){
    assert.equal(completeLength(spec,'18'),'18em',spec.key);assert.doesNotThrow(()=>validateAuthoringValue(spec,completeLength(spec,'18')),spec.key);
    for(const text of ['0','auto','60%','12px','calc(1em + 2px)'])assert.equal(completeLength(spec,text),text,spec.key+' '+text);
    assert.throws(()=>validateAuthoringValue(spec,completeLength(spec,'18 furlongs')),spec.key);
  }
  for(const key of ['margin','padding','font_scale','theme_spacing'])assert.equal(completeLength(definition.properties.find(p=>p.key===key),'18'),'18',key);
});
