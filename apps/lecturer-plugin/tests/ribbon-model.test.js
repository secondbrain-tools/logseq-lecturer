import test from 'node:test';
import assert from 'node:assert/strict';
import schema from '../config/schema.js';
import {inheritedPropertyKeys} from '../src/model.js';
import {ribbonModel,ribbonPosition,ribbonFieldUsesNativeEditor} from '../src/ribbon-model.js';
import {RIBBON_TABS} from '../config/ribbon.js';
const make=(type,extra={})=>{
 const types=[];const visit=k=>{if(types.includes(k))return;types.push(k);schema.tags.find(t=>t.key===k).parents.forEach(visit);};visit(type);
 return {types,values:{$types:types,$content:[],block_type:types.includes('block')?type:undefined,...extra},all:schema.properties.filter(p=>inheritedPropertyKeys(schema,types).includes(p.key))};
};
test('all active tags have ordered tabs and exactly one position for every active field',()=>{
 for(const tag of schema.tags.filter(t=>!t.abstract&&!t.legacy)){
  const model=make(tag.key,tag.key==='slide'?{slide_type:'title'}:{}),r=ribbonModel(schema,model,{showAll:true});
  assert.ok(r.tabs.every(t=>t.fields.length));if(r.tabs[0]?.key==='tag')assert.equal(r.tabs[0].label,tag.key==='app-component'?'App Component':tag.name.split('.').at(-1));
  const indices=r.tabs.map(t=>RIBBON_TABS.findIndex(x=>x.key===t.key));assert.deepEqual(indices,[...indices].sort((a,b)=>a-b));
  const fields=r.tabs.flatMap(t=>t.fields.map(p=>p.key)).concat(r.header.map(p=>p.key),r.recovery.map(p=>p.key));
  assert.equal(new Set(fields).size,fields.length);assert.deepEqual([...fields].sort(),model.all.filter(p=>!p.deprecated&&!ribbonFieldUsesNativeEditor(p.key)).map(p=>p.key).sort());
 }
});
test('layout always precedes appearance and behavior, independent of schema field order',()=>{
 const model=make('group',{slide_layout:'columns'});model.all.reverse();
 assert.deepEqual(ribbonModel(schema,model).tabs.filter(t=>['tag','layout','appearance','behavior'].includes(t.key)).map(t=>t.key),['layout','appearance','behavior']);
});
test('Browser ribbons expose all applicable settings at their respective outline levels',()=>{
 const direct={$insideBrowser:true,$context:['browser']},nested={$insideBrowser:true,$context:['group']};
 const fields=(type,values,expected)=>{
  const ribbon=ribbonModel(schema,make(type,values));
  const keys=ribbon.tabs.flatMap(tab=>tab.fields.filter(p=>p.export?.path?.startsWith('browser.')).map(p=>p.key));
  assert.deepEqual(keys.sort(),[...expected].sort());
  return ribbon;
 };
 const tab=['browser_initial','browser_locked'],display=['browser_display','browser_size','browser_session'];
 const page=['browser_source','browser_page_key','icon'];
 fields('browser',{},display);
 fields('browser-pane',{browser_size:'custom',browser_source:'website'},[...display,'browser_height',...page,'browser_url']);
 fields('group',direct,tab);
 fields('group',nested,[]);
 fields('group',{},[]);
 const grouped=fields('browser-pane',{...nested,browser_source:'service'},[...page,'browser_service']);
 assert.match(grouped.search.find(i=>i.property.key==='browser_initial').hint,/on the Group/);
 const spare=fields('browser-pane',{...direct,browser_source:'website',browser_initial:'tab'},[...page,'browser_url','browser_initial']);
 assert.match(spare.search.find(i=>i.property.key==='browser_locked').hint,/Choose Shown/);
 for(const [browser_source,connection] of [['preview',['domain_preset','port']],['code-server',['project_directory','project_source']]]){
  const ribbon=fields('browser-pane',{...direct,browser_source},[...page,...tab,...connection]);
  assert.deepEqual(ribbon.groups[0].fields.map(p=>p.key),tab);
  assert.deepEqual(ribbon.tabs.find(t=>t.key==='connection').fields.map(p=>p.key),connection);
 }
});
test('media tabs use local detected content and mixed media has one primary position',()=>{
 const model=make('block',{$content:['image','video','code','diagram']});const r=ribbonModel(schema,model);
 assert.deepEqual(r.tabs.filter(t=>['image','video','code','diagram'].includes(t.key)).map(t=>t.key),['image','video','code','diagram']);
 const plain=ribbonModel(schema,make('block'));assert.ok(!plain.tabs.some(t=>['image','video','code','diagram'].includes(t.key)));
 assert.equal(ribbonPosition(schema.properties.find(p=>p.key==='video_loop'),model.values),'video');
});
test('inactive search reveals fields without changing prerequisites or values',()=>{
 const model=make('block'),before=structuredClone(model);const search=ribbonModel(schema,model).search.find(i=>i.property.key==='code_highlights');assert.equal(search.active,false);assert.match(search.hint,/code/);
 const r=ribbonModel(schema,model,{revealed:new Set(['code_highlights']),active:'code'});assert.equal(r.active,'code');assert.deepEqual(model,before);
 assert.equal(ribbonModel(schema,model,{active:'code'}).active,'appearance');
});
test('output-specific appearance, media and layout fields stay with their function',()=>{
 const model=make('slide',{$content:['image']});for(const [key,tab]of [['document_layout','slide'],['presentation_view','appearance'],['document_media_width','image']])assert.equal(ribbonPosition(schema.properties.find(p=>p.key===key),model.values,model.types),tab);
 const block=make('block');assert.equal(ribbonPosition(schema.properties.find(p=>p.key==='document_layout'),block.values,block.types),'layout');
});

test('shortcut row is removed for every content type',()=>{for(const type of ['block','table','contents','output-note','bibliography'])assert.deepEqual(ribbonModel(schema,make(type)).actions,[]);});

test('Design holds view, surface, text and spacing; rare settings are under More',()=>{
 const model=make('block');
 for(const [key,tab]of [['view','appearance'],['tone','appearance'],['block_background','appearance'],['font_scale','appearance'],['padding_top','appearance'],['margin','appearance'],['font_size','more'],['figure_caption','more'],['page_break','more']])assert.equal(ribbonPosition(schema.properties.find(p=>p.key===key),model.values,model.types),tab,key);
 assert.deepEqual(ribbonModel(schema,model).tabs.map(t=>t.label),['Layout','Design','Animation','More']);
 assert.deepEqual(ribbonModel(schema,make('group')).tabs.map(t=>t.label),['Layout','Design','Animation','More']);
});
test('a Slide opens on Slide with four tabs and no tab named after an output',()=>{
 const model=make('slide',{page_break:true});model.storedValues={page_break:true};
 const r=ribbonModel(schema,model);
 assert.deepEqual(r.tabs.map(t=>t.label),['Slide','Design','Animation','More']);assert.equal(r.active,'slide');
 assert.equal(r.tabs.find(t=>t.key==='more').setCount,1);
 for(const label of ['Presentation','Text','Spacing','Figures','Document','Contents','Sources'])assert.ok(!r.tabs.some(t=>t.label===label),label);
 assert.deepEqual(r.groups.map(g=>[g.label,g.arrangedRow,g.column]),[['Layout',1,false],['Show',2,false],['Align',null,true]]);
 assert.equal(r.arranged,true);
});
test('each tab arranges its groups in rows, and other groups follow in a further row',()=>{
 const slide=make('slide',{slide_type:'title'}),rows=active=>ribbonModel(schema,slide,{active}).groups.map(g=>[g.label,g.arrangedRow]);
 assert.deepEqual(rows('appearance'),[['View and tone',1],['Background and frame',2],['Block surface',2],['Text',3],['Spacing',3]]);
 assert.deepEqual(rows('more').slice(0,3),[['Contents',1],['Sources',1],['Text',1]]);
 assert.deepEqual(rows('more').find(([label])=>label==='Page flow'),['Page flow',2]);
 const block=ribbonModel(schema,make('block'),{active:'layout'});
 assert.deepEqual(block.groups.map(g=>[g.label,g.arrangedRow,g.column]),[['Layout',1,false],['Align',null,true]]);
 const publication=ribbonModel(schema,make('publication'),{active:'tag'});
 assert.deepEqual(publication.groups.map(g=>[g.label,g.arrangedRow]),[['Outputs',1],['Structure',1],['Date',1],['Title page',2]]);
 const design=ribbonModel(schema,make('publication'),{active:'appearance'});
 assert.deepEqual(design.groups.map(g=>[g.label,g.arrangedRow]),[['Design profile',1],['Text',1],['Transition',1],['Default content',2],['Default layout',3],['Slides',3],['Footer',4]]);
 const table=ribbonModel(schema,make('table'),{});assert.equal(table.arranged,false);assert.ok(table.groups.every(g=>g.arrangedRow==null));
});
test('captions live in the media or Table task, otherwise under More',()=>{
 const caption=schema.properties.find(p=>p.key==='figure_caption');
 assert.equal(ribbonPosition(caption,{$content:[]},['slide','structure']),'more');
 assert.equal(ribbonPosition(caption,{$content:['image']},['block','node']),'image');
 assert.equal(ribbonPosition(caption,{$content:['table']},[]),'table');
 assert.equal(ribbonPosition(caption,{$content:[]},['table','block','node']),'tag');
});

import {fieldValueState} from '../src/ribbon-model.js';
test('indicators use stored values, including false and zero, instead of inferred display defaults',()=>{
 const model=make('block',{view:'plain',tone:'neutral'});model.storedValues={page_break:false,font_scale:0,figure_caption:'',margin:'   ',view:undefined};
 assert.equal(fieldValueState(model,'page_break'),'set');assert.equal(fieldValueState(model,'font_scale'),'set');
 for(const key of ['view','tone','figure_caption','margin'])assert.equal(fieldValueState(model,key),'unset');
 const r=ribbonModel(schema,model);assert.equal(r.tabs.find(t=>t.key==='appearance').setCount,1);assert.equal(r.tabs.find(t=>t.key==='more').setCount,1);
});
test('tab indicators include saved values outside the visible panel and distinguish unsaved clears',()=>{
 const model=make('block');model.storedValues={view:'card',tone:'warning'};
 const r=ribbonModel(schema,model,{active:'layout',pending:{view:''}});
 assert.equal(r.tabs.find(t=>t.key==='appearance').setCount,2);assert.equal(r.tabs.find(t=>t.key==='appearance').draftCount,1);
 assert.equal(fieldValueState(model,'view',{view:''}),'draft');delete model.storedValues.view;
 assert.equal(fieldValueState(model,'view'),'unset');
});
