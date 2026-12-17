// Footer texts of the Slides (change fill-slide-footer-from-publication): the three
// fields, their place in the Design tab, their help and their default state.
import test from 'node:test';
import assert from 'node:assert/strict';
import schema from '../config/schema.js';
import {inheritedPropertyKeys} from '../src/model.js';
import {ribbonModel,ribbonEmptyLabel,ribbonFieldLabel,ribbonFieldSize} from '../src/ribbon-model.js';
import {authoringContract} from '../src/authoring-contract.js';

const KEYS=['footer_left','footer_center','footer_right'];
const make=type=>{
 const types=[];const visit=k=>{if(types.includes(k))return;types.push(k);schema.tags.find(t=>t.key===k).parents.forEach(visit);};visit(type);
 return {types,values:{$types:types,$content:[]},all:schema.properties.filter(p=>inheritedPropertyKeys(schema,types).includes(p.key))};
};
const field=key=>schema.properties.find(p=>p.key===key);

test('The three footer texts are Presentation fields of Lecture and Design profile',()=>{
 const contract=authoringContract(schema);
 for(const [key,side,label,fallback]of [['footer_left','left','Footer left','{author}'],['footer_center','center','Footer center','{date}'],['footer_right','right','Footer right','{slide}']]){
  const p=field(key);
  assert.equal(p.label,label);assert.equal(p.type,'default');assert.equal(p.choices,undefined);
  assert.deepEqual(p.export,{target:'presentation',path:'footer.'+side,legacy:[]});
  for(const tag of ['publication','design-profile'])assert.ok(schema.tags.find(t=>t.key===tag).properties.includes(key),tag);
  const record=contract.fields.find(f=>f.key===key);
  assert.deepEqual(record.semantics.defaultScopes,['publication','design-profile']);
  // The Lecturer default keeps today's footer of a Template that draws none.
  assert.deepEqual(record.semantics.defaults.effective,{kind:'value',value:fallback});
 }
});

for(const type of ['publication','design-profile'])test(`Left, Center and Right form the group Footer of the Design tab (${type})`,()=>{
 const model=ribbonModel(schema,make(type),{active:'appearance'});
 const footer=model.groups.find(g=>g.label==='Footer');
 assert.deepEqual(footer?.fields.map(f=>f.key),KEYS);
 assert.deepEqual(KEYS.map(k=>ribbonFieldLabel(field(k))),['Left','Center','Right']);
 // Wide text inputs, like Subtitle.
 assert.deepEqual(KEYS.map(k=>ribbonFieldSize(field(k))),KEYS.map(()=>ribbonFieldSize(field('subtitle'))));
});

test('Read what a placeholder shows',()=>{
 const help=field('footer_center').ui.help;
 for(const [name,meaning]of [['title','title'],['subtitle','subtitle'],['author','author'],['date','date'],['chapter','Chapter'],['slide','number of the Slide'],['slides','number of Slides'],['none','nothing']]){
  assert.match(help,new RegExp('\\{'+name+'\\}[^{]*'+meaning),name);
 }
 for(const key of ['footer_left','footer_right'])assert.equal(field(key).ui.help,help);
});

test('An empty footer text shows that the Template default applies',()=>{
 for(const key of KEYS)assert.equal(ribbonEmptyLabel(field(key)),'Template default');
});
