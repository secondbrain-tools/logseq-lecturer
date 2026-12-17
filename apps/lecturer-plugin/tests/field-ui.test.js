import test from 'node:test';
import assert from 'node:assert/strict';
import schema from '../config/schema.js';
import { validateSchema } from '../src/model.js';
import { fieldIsRelevant,orderedFields } from '../src/field-ui.js';
const p=key=>schema.properties.find(x=>x.key===key);
test('tracks depend on layout without introducing new tags',()=>{assert.equal(fieldIsRelevant(p('column_tracks'),{slide_layout:'flow'}),false);assert.equal(fieldIsRelevant(p('column_tracks'),{slide_layout:'columns'}),true);assert.equal(fieldIsRelevant(p('row_tracks'),{slide_layout:'rows'}),true);});
test('reveal controls require an explicit animated effect',()=>{assert.equal(fieldIsRelevant(p('reveal_step'),{}),false);assert.equal(fieldIsRelevant(p('reveal_step'),{reveal_effect:'immediate'}),false);assert.equal(fieldIsRelevant(p('reveal_step'),{reveal_effect:'fade-in'}),true);});
test('advance interval requires both active sequence and automatic mode',()=>{assert.equal(fieldIsRelevant(p('advance_interval'),{sequence_mode:'none',advance_mode:'automatic'}),false);assert.equal(fieldIsRelevant(p('advance_interval'),{sequence_mode:'slides',advance_mode:'automatic'}),true);});
test('show all is non-destructive and bypasses field filtering',()=>{const values={slide_layout:'flow',column_tracks:'1fr 2fr'};assert.equal(fieldIsRelevant(p('column_tracks'),values,{showAll:true}),true);assert.equal(values.column_tracks,'1fr 2fr');});
test('schema rejects invalid conditional-property references',()=>{const copy=structuredClone(schema);copy.properties[0].ui.showWhen={property:'missing',equals:true};assert.throws(()=>validateSchema(copy),/Unknown condition property/);});
test('importance precedes group order and duplicate field rows are removed',()=>{assert.deepEqual(orderedFields(schema,['column_tracks','visibility','visibility']).map(x=>x.key),['column_tracks','visibility']);});
test('core selector and single-field visibility schema validate',()=>{assert.doesNotThrow(()=>validateSchema(schema));const block=schema.tags.find(t=>t.key==='block');assert.equal(block.abstract,false);assert.ok(block.properties.includes('visibility'));assert.ok(!block.properties.includes('document_visibility'));});

import {emptyFieldLabel} from '../src/field-ui.js';
test('empty labels are compact without changing the schema or its help',()=>{
 const p={ui:{emptyLabel:'Standard / no local override',help:'No local override'}};
 assert.equal(emptyFieldLabel(p),'Default');assert.equal(p.ui.emptyLabel,'Standard / no local override');
 assert.equal(emptyFieldLabel({ui:{emptyLabel:'Use parent setting'}}),'Inherit');assert.equal(emptyFieldLabel({ui:{emptyLabel:'Generated (automatic)'}}),'Auto');
});
