import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import schema from '../config/schema.js';
import {inheritedPropertyKeys} from '../src/model.js';
import {isColor,validateAuthoringValue} from '../src/authoring-contract.js';
import {retiredInputDiagnostics,withoutRetiredValues} from '../src/authoring-scope.js';
import {ribbonModel,ribbonFieldLabel,ribbonHelpProperty,ribbonRetiredValues} from '../src/ribbon-model.js';
// retire-image-text-fields: the Slide background is a colour, and a Contents block has no image field.
// The examples are shared with apps/lecturer-app/tests/native/test_slide_background_color.py.
const EXAMPLES=JSON.parse(fs.readFileSync(new URL('../../lecturer-app/tests/fixtures/slide-background-colors.json',import.meta.url),'utf8'));
const property=schema.properties.find(p=>p.key==='slide_background');
const model=(type,stored)=>({types:[type],values:{$types:[type],$content:[],...stored},storedValues:stored,all:inheritedPropertyKeys(schema,[type]).map(k=>schema.properties.find(p=>p.key===k))});

test('the plugin and the app agree on what a colour is',()=>{
  for(const value of EXAMPLES.colors){assert.equal(isColor(value),true,value);assert.doesNotThrow(()=>validateAuthoringValue(property,value),value);}
  for(const value of EXAMPLES.retired){assert.equal(isColor(value),false,value);assert.throws(()=>validateAuthoringValue(property,value),/#e9c46a/,value);}
  assert.doesNotThrow(()=>validateAuthoringValue(property,''));
});

test('a stored address is listed in the notice and not shown as the value',()=>{
  const stored={slide_background:'../assets/hall.jpg',background_opacity:.5};
  const items=ribbonRetiredValues(schema,retiredInputDiagnostics(schema,['slide'],stored),stored);
  assert.deepEqual(items.map(i=>[i.key,i.label,i.value]),[['slide_background','Slide background','../assets/hall.jpg']]);
  assert.deepEqual(withoutRetiredValues(stored),{background_opacity:.5});
  assert.equal(stored.slide_background,'../assets/hall.jpg');
});

test('a stored colour is the value and needs no notice',()=>{
  const stored={slide_background:'#20252b'};
  assert.deepEqual(retiredInputDiagnostics(schema,['slide'],stored),[]);
  assert.deepEqual(withoutRetiredValues(stored),stored);
});

test('the field is named Background color and its help names no path or address',()=>{
  assert.equal(ribbonFieldLabel(property),'Background color');
  for(const help of [property.ui.help,ribbonHelpProperty(property).ui.help]){
    assert.match(help,/#e9c46a/);assert.match(help,/ll\.Slide\.Background/);
    assert.doesNotMatch(help,/\bpath\b|address|\bURL\b|asset/i);
  }
  assert.match(ribbonHelpProperty(property).ui.help,/Clear this color/);
});

test('the image fields of a Contents block are offered nowhere and their stored values are listed',()=>{
  const stored={contents_image:'../assets/map.png',contents_image_position:'left'};
  const ribbon=ribbonModel(schema,model('contents',stored),{showAll:true});
  const offered=[...ribbon.tabs.flatMap(t=>t.fields),...ribbon.search.map(s=>s.property)].map(p=>p.key);
  assert.ok(offered.includes('presentation_contents_mode'));
  for(const key of Object.keys(stored))assert.ok(!offered.includes(key),key);
  assert.deepEqual(ribbonRetiredValues(schema,retiredInputDiagnostics(schema,['contents'],stored),stored).map(i=>i.key).sort(),Object.keys(stored).sort());
});
