// Slide variant and Chapter-start variant (change add-inverse-slide-variant): the two
// fields, their place in the ribbon and their default state.
import test from 'node:test';
import assert from 'node:assert/strict';
import schema from '../config/schema.js';
import {inheritedPropertyKeys} from '../src/model.js';
import {ribbonControl,ribbonModel,ribbonEmptyLabel,ribbonFieldLabel} from '../src/ribbon-model.js';
import {authoringContract} from '../src/authoring-contract.js';

const make=(type,values={})=>{
 const types=[];const visit=k=>{if(types.includes(k))return;types.push(k);schema.tags.find(t=>t.key===k).parents.forEach(visit);};visit(type);
 return {types,values:{$types:types,$content:[],...values},storedValues:values,all:schema.properties.filter(p=>inheritedPropertyKeys(schema,types).includes(p.key))};
};
const field=key=>schema.properties.find(p=>p.key===key);
const places=(type,key,values)=>['tag','slide','appearance','contents'].flatMap(active=>{
 const model=ribbonModel(schema,make(type,values),{active});
 return model.active===active?model.groups.filter(g=>g.fields.some(f=>f.key===key)).map(g=>[active,g.label,g.fields.map(f=>f.key)]):[];
});

test('Both fields are Presentation choices with the same two variants',()=>{
 const contract=authoringContract(schema);
 for(const [key,path,tags,scopes]of [
  ['slide_variant','appearance.slideVariant',['design-profile','publication','slide'],['publication','design-profile']],
  ['chapter_start_variant','contents.chapterStart.variant',['chapter','design-profile','publication'],['publication','design-profile']]]){
  assert.deepEqual(field(key).choices.map(c=>[c.key,c.label]),[['standard','Standard'],['inverse','Inverse']]);
  assert.deepEqual(field(key).export,{target:'presentation',path,legacy:[]});
  assert.deepEqual(schema.tags.filter(t=>t.properties.includes(key)).map(t=>t.key).sort(),tags);
  const record=contract.fields.find(f=>f.key===key);
  assert.deepEqual(record.semantics.defaultScopes,scopes);
  assert.deepEqual(record.semantics.defaults.effective,{kind:'unset'});
  assert.ok(field(key).ui.help.length>60,key);
 }
});

test('Variant stands beside the background of a Slide of every type',()=>{
 for(const values of [{},{slide_type:'title',title_slide_style:'banner'}]){
  const [[,label,keys],...more]=places('slide','slide_variant',values);
  assert.equal(label,'Background and frame');assert.ok(keys.includes('slide_background'));assert.deepEqual(more,[]);
 }
 assert.equal(ribbonFieldLabel(field('slide_variant')),'Variant');
});

test('Lecture and Design profile offer the default in their Design tab',()=>{
 for(const type of ['publication','design-profile'])assert.deepEqual(places(type,'slide_variant').map(([tab,label])=>[tab,label]),[['appearance','Slides']],type);
});

test('The Chapter-start variant stands among the Chapter-start settings',()=>{
 for(const type of ['chapter','publication','design-profile']){
  const [[tab,label,keys]]=places(type,'chapter_start_variant');
  assert.deepEqual([tab,label],['contents','Presentation chapter-start slide'],type);assert.ok(keys.includes('chapter_start_mode'));
  // A Chapter without a Chapter-start slide has nothing to colour.
  assert.deepEqual(places(type,'chapter_start_variant',{chapter_start_mode:'off'}),[],type);
 }
});

test('A Block and a Group offer no variant',()=>{
 for(const type of ['block','group'])for(const key of ['slide_variant','chapter_start_variant'])assert.deepEqual(places(type,key),[]);
});

test('The two choices are shown directly, and an unset control says that the default applies',()=>{
 for(const key of ['slide_variant','chapter_start_variant']){
  const unset=ribbonControl(field(key),{});
  assert.equal(unset.form,'segments');assert.equal(unset.local,false);
  assert.equal(ribbonEmptyLabel(field(key)),'Use defaults');
  const inverse=ribbonControl(field(key),{[key]:'inverse'});
  assert.equal(inverse.local,true);assert.equal(inverse.value,'inverse');
  // Choosing the pressed variant again removes the local value.
  assert.equal(inverse.activate('inverse'),null);assert.equal(inverse.activate('standard'),'standard');
 }
});
