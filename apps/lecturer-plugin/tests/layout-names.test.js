// One name per layout in every type's ribbon (openspec authoring-ribbons, "Name each layout once";
// change clarify-layouts-tools-and-keys).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import schema from '../config/schema.js';
import {ribbonControl} from '../src/ribbon-model.js';

const NAMES={flow:'Flow',stack:'Stack',columns:'Columns',rows:'Rows','split-x':'Side by side','split-y':'Top and bottom','centered-stack':'Centered stack'};
const LAYOUT_FIELDS=['slide_layout','layout_common','document_layout','default_slide_layout','default_block_layout'];
const p=key=>schema.properties.find(p=>p.key===key);

test('every layout field names a layout as the Slide does',()=>{
  const found=schema.properties.filter(p=>(p.choices??[]).some(c=>c.key==='split-x'));
  assert.deepEqual(found.map(p=>p.key).sort(),[...LAYOUT_FIELDS].sort());
  for(const key of LAYOUT_FIELDS)for(const choice of p(key).choices)if(NAMES[choice.key])assert.equal(choice.label,NAMES[choice.key],key+' '+choice.key);
});

test('the gallery of a Block and of a Slide shows the same names, and a stored key keeps its name',()=>{
  const names=key=>Object.fromEntries(ribbonControl(p(key),{}).options.map(o=>[o.key,o.label]));
  const slide=names('slide_layout'),block=names('layout_common');
  for(const key of ['split-x','split-y','centered-stack'])assert.equal(block[key],slide[key],key);
  assert.equal(block['split-x'],'Side by side');
  assert.ok(!Object.values({...slide,...block}).some(label=>/Split-|Centered-stack/.test(label)));
  const stored=ribbonControl(p('layout_common'),{layout_common:'split-x'},'split-x');
  assert.equal(stored.value,'split-x');assert.equal(stored.options.find(o=>o.key===stored.value).label,'Side by side');
});

test('the projected authoring contract carries the names',async()=>{
  const contract=JSON.parse(await fs.readFile(new URL('../docs/authoring-contract.json',import.meta.url)));
  for(const field of contract.fields.filter(f=>LAYOUT_FIELDS.includes(f.key)))
    for(const choice of field.choices)if(NAMES[choice.key])assert.equal(choice.label,NAMES[choice.key],field.key+' '+choice.key);
});
