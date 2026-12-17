import test from 'node:test';import assert from 'node:assert/strict';
import definition from '../config/schema.js';import {resolveSchema} from '../src/model.js';
import {additionalFields,editorFields,describeCondition,inactiveHint} from '../src/additional-fields.js';
import {fieldIsRelevant,fieldIsInline,orderedFields} from '../src/field-ui.js';
const schema=await resolveSchema(definition);
function model(keys,values={}){values={$firstSlide:true,...values,$types:keys.includes('slide_type')?['slide']:['block']};const all=orderedFields(schema,keys);return {all,values,visible:all.filter(p=>fieldIsRelevant(p,values)&&(fieldIsInline(p,values)||values[p.key]!=null))};}
const slideKeys=schema.tags.find(t=>t.key==='slide').properties;
test('picker excludes already displayed fields and separates inactive conditions',()=>{
 const m=model(slideKeys,{slide_layout:'flow'}),items=additionalFields(m,schema);
 assert.ok(!items.some(i=>i.property.key==='slide_layout'));assert.ok(!items.some(i=>i.property.key==='slide_type'));
 assert.equal(items.find(i=>i.property.key==='transition').active,true);
 assert.equal(items.find(i=>i.property.key==='column_tracks').active,false);
 assert.match(items.find(i=>i.property.key==='column_tracks').hint,/Layout = Columns/);
});
test('revealing an inactive field changes no selection, input or visibility rule',()=>{
 const m=model(slideKeys,{slide_layout:'flow'}),before=structuredClone(m),pins=new Set(['column_tracks']);
 const fields=editorFields(m,pins);assert.ok(fields.some(p=>p.key==='column_tracks'));assert.deepEqual(m,before);
 assert.equal(fieldIsRelevant(fields.find(p=>p.key==='column_tracks'),m.values),false);
 assert.ok(!additionalFields(m,schema,pins).some(i=>i.property.key==='column_tracks'));
});
test('reveal order follows schema importance, not clicking order',()=>{
 const m=model(slideKeys,{slide_layout:'flow'});const fields=editorFields(m,new Set(['visibility','column_tracks','placement']));
 assert.deepEqual(fields.map(p=>p.key),['slide_layout','slide_type','placement','column_tracks','visibility']);
});
test('unknown and other-type field keys never expand the schema or picker',()=>{
 const m=model(slideKeys);assert.ok(!editorFields(m,new Set(['author','unknown'])).some(p=>p.key==='author'));
 assert.ok(!additionalFields(m,schema).some(i=>i.property.key==='quote_author'));
});
test('picker inherits shared fields from the current type through the model',()=>{
 const keys=[...schema.tags.find(t=>t.key==='block').properties,...schema.tags.find(t=>t.key==='quote').properties];
 const m=model(keys,{block_type:'quote'});assert.ok(additionalFields(m,schema).some(i=>i.property.key==='visibility'));
 assert.ok(editorFields(m).some(p=>p.key==='quote_author'));
});
test('deprecated legacy settings are not offered even if a model includes them',()=>{
 const m=model(['presentation_visibility','document_visibility','visibility']);
 assert.deepEqual(additionalFields(m,schema).map(i=>i.property.key),['visibility']);
 assert.ok(!editorFields(m,new Set(['presentation_visibility'])).length);
});
test('existing relevant values already in the form are never offered twice',()=>{
 const m=model(slideKeys,{slide_layout:'columns',transition:'fade',column_tracks:'1fr 2fr'});
 const items=additionalFields(m,schema,new Set(['transition']));assert.ok(!items.some(i=>i.property.key==='transition'||i.property.key==='column_tracks'));
 assert.equal(editorFields(m,new Set(['transition'])).filter(p=>p.key==='transition').length,1);
});
test('Lecture picker includes Author, Subtitle, Visibility and delegated Design profile',()=>{
 const m=model(schema.tags.find(t=>t.key==='publication').properties,{date_mode:'generation'});
 const items=additionalFields(m,schema);
 for(const key of ['author','subtitle','visibility','design_profile'])assert.ok(items.some(i=>i.property.key===key));
 assert.match(items.find(i=>i.property.key==='publication_date').hint,/Date = Custom/);
});
test('compound conditions have human-readable stable labels',()=>{
 const text=describeCondition({all:[{property:'slide_layout',equals:'columns'},{any:[{property:'reveal_step',gte:2},{property:'author',exists:false}]}]},schema);
 assert.match(text,/Layout = Columns/);assert.match(text,/Reveal step >= 2/);assert.match(text,/Author is unset/);
 assert.match(describeCondition({property:'outputs',includes:'document'},schema),/Outputs includes Document/);
});
test('no inactive notice remains once the condition becomes satisfied',()=>{
 const spec=schema.properties.find(p=>p.key==='column_tracks');assert.equal(inactiveHint(spec,schema,{slide_layout:'columns'}),'');
});
