import test from 'node:test';
import assert from 'node:assert/strict';
import definition from '../config/schema.js';
import {resolveSchema,entityId,entityIdent,inheritedPropertyKeys} from '../src/model.js';
import {SchemaInstaller} from '../src/installer.js';
import {MemoryGateway,MemoryStore} from './mock-gateway.js';
import {firstSlideContext} from '../src/structure-context.js';
import {initializeDefaults} from '../src/authoring-defaults.js';
import {outlineModel} from '../src/outline-fields.js';
import {fieldIsVisible,editorGroup} from '../src/field-ui.js';
import {contentsPlan} from '../src/contents-settings.js';
import {layoutCellLabels} from '../src/layout-guides.js';
import {selectedHelp} from '../src/property-help.js';
const schema=await resolveSchema(definition),spec=key=>schema.properties.find(p=>p.key===key);
async function setup(){
  const g=new MemoryGateway(),i=new SchemaInstaller(g,schema,new MemoryStore());const {inventory:inv}=await i.install('ll.');
  const node=(title,type,parent,order)=>g.insert({'block/title':title,'block/tags':[entityId(inv.tags.get(type))],...(parent?{'block/parent':entityId(parent)}:{}),'block/order':order});
  const pub=node('Lecture','publication'),ch=node('Chapter','chapter',pub,'b'),second=node('Second slide','slide',ch,'b'),first=node('First slide','slide',ch,'a');
  return {g,i,inv,node,pub,ch,first,second};
}
test('all properties and values have reusable help, with meaningful common examples',()=>{
  for(const p of schema.properties){assert.ok(p.ui.help?.length>25,p.key);for(const c of p.choices??[])assert.ok(c.help?.length>15,`${p.key}/${c.key}`);}
  assert.match(spec('column_tracks').ui.help,/1fr 2fr/);
  assert.match(selectedHelp(spec('slide_layout'),'columns'),/direct child.*column/i);
  assert.match(selectedHelp(spec('layout_ratio'),'one-two'),/twice/);
});
test('presentation tracks, ratio and gap share a group distinct from document settings',()=>{
  const values={slide_layout:'columns',document_layout:'rows'};
  assert.equal(new Set(['slide_layout','column_tracks','layout_ratio','layout_gap'].map(k=>editorGroup(spec(k),values).key)).size,1);
  assert.match(editorGroup(spec('column_tracks'),values).label,/columns/);
  assert.notEqual(editorGroup(spec('column_tracks'),values).key,editorGroup(spec('document_layout'),values).key);
});
test('first slide uses outline order across chapters, never entity creation order',async()=>{
  const t=await setup();assert.equal((await firstSlideContext(t.first,t.inv,t.g)).firstSlide,true);assert.equal((await firstSlideContext(t.second,t.inv,t.g)).firstSlide,false);
  const earlier=t.node('Earlier chapter','chapter',t.pub,'a'),earlierSlide=t.node('Earlier slide','slide',earlier,'a');
  assert.equal((await firstSlideContext(t.first,t.inv,t.g)).firstSlide,false);assert.equal((await firstSlideContext(earlierSlide,t.inv,t.g)).firstSlide,true);
  const before=t.g.writes.length;await outlineModel(t.first,schema,t.inv,t.g,await t.g.parentEdges());assert.equal(t.g.writes.length,before);
});
test('Title initializes only a missing first-slide type; explicit preferences and reordering are preserved',async()=>{
  const t=await setup(),property=t.inv.properties.get('slide_type'),key=entityIdent(property);
  await initializeDefaults(t.g,await t.i.session(),t.first['block/uuid'],schema,t.inv,['slide']);
  const titleChoice=spec('slide_type').choices.find(c=>c.key==='title');assert.equal(t.first[key],entityId(t.inv.choices.get(titleChoice.uuid)));
  await initializeDefaults(t.g,await t.i.session(),t.second['block/uuid'],schema,t.inv,['slide']);assert.equal(t.second[key],undefined);
  t.first['block/order']='z';await initializeDefaults(t.g,await t.i.session(),t.first['block/uuid'],schema,t.inv,['slide']);assert.equal(t.first[key],entityId(t.inv.choices.get(titleChoice.uuid)));
  const u=await setup();await initializeDefaults(u.g,await u.i.session(),u.first['block/uuid'],schema,u.inv,['slide'],()=>{},{overrides:{slide:{slide_type:null}}});assert.equal(u.first[entityIdent(u.inv.properties.get('slide_type'))],undefined);
});
test('missing or ambiguous native order never writes a contextual slide default',async()=>{
  const t=await setup();delete t.first['block/order'];assert.equal((await firstSlideContext(t.first,t.inv,t.g)).firstSlide,null);
  await initializeDefaults(t.g,await t.i.session(),t.first['block/uuid'],schema,t.inv,['slide']);assert.equal(t.first[entityIdent(t.inv.properties.get('slide_type'))],undefined);
  t.first['block/order']='b';assert.equal((await firstSlideContext(t.first,t.inv,t.g)).firstSlide,null);
});
test('normal later-slide types stay in the picker while explicit Title remains visible',()=>{
  assert.equal(fieldIsVisible(spec('slide_type'),{$firstSlide:false,slide_type:'standard'}),false);
  assert.equal(fieldIsVisible(spec('slide_type'),{$firstSlide:true,$types:['slide']}),true);
  assert.equal(fieldIsVisible(spec('slide_type'),{$firstSlide:false,slide_type:'title'}),true);
});
test('publication numbering and chapter override share the same permanent field',()=>{
  for(const type of ['publication','chapter','design-profile'])assert.ok(inheritedPropertyKeys(schema,[type]).includes('numbering'));
  assert.match(spec('numbering').ui.help,/Lecture-wide/);assert.ok(spec('numbering').previousLabels.includes('Numbering'));
});
test('document and chapter contents are independent, preserve false, and support image/output overrides',()=>{
  const defaults=contentsPlan();assert.equal(defaults.document.placement,'after-title');assert.equal(defaults.chapter.enabled,false);
  const plan=contentsPlan({chapter_contents:true,document_contents_depth:3},{chapter_contents_outputs:'document',chapter_contents_highlight:false,chapter_contents_depth:2,chapter_contents_image:'../assets/map.png'});
  assert.equal(plan.document.depth,3);assert.deepEqual(plan.chapter.outputs,['document']);assert.equal(plan.chapter.highlightCurrentChapter,false);assert.equal(plan.chapter.depth,2);assert.equal(plan.chapter.image,'../assets/map.png');
  assert.equal(contentsPlan({chapter_contents:true},{chapter_contents:false}).chapter.enabled,false);
  assert.equal(contentsPlan({chapter_contents:true},{},{manualChapterContents:true}).chapter.enabled,false);
  const mixed=contentsPlan({chapter_contents:true,chapter_contents_outputs:'both'},{},{manualChapterContents:['document']});assert.equal(mixed.chapter.enabled,true);assert.deepEqual(mixed.chapter.outputs,['presentation']);
  assert.equal(contentsPlan({}, {}, {manualDocumentContents:true}).document.enabled,false);
  assert.deepEqual(contentsPlan({chapter_contents:true}).chapter.outputs,['presentation']);assert.equal(contentsPlan({chapter_contents:true}).chapter.highlightCurrentChapter,true);
});
test('layout labels describe direct cells independently per output',()=>{
  assert.deepEqual(layoutCellLabels({slide_layout:'columns',document_layout:'rows'},1,3),['Presentation · Column 2 of 3','Document · Row 2 of 3']);
  assert.deepEqual(layoutCellLabels({slide_layout:'flow'},0,2),[]);
});

test('chapter-start estimates honor local Off and keep document settings independent',()=>{
  const publication={chapter_start_mode:'both',chapter_contents:true,chapter_contents_outputs:'both',document_contents_depth:3};
  const optedOut=contentsPlan(publication,{chapter_start_mode:'off'});
  assert.deepEqual(optedOut.chapter.outputs,['document']);
  assert.equal(optedOut.document.depth,3);
  assert.equal(contentsPlan(publication,{chapter_contents:false}).chapter.presentationMode,'off');
  assert.equal(contentsPlan(publication,{chapter_contents_outputs:'document'}).chapter.presentationMode,'off');
  assert.deepEqual(contentsPlan(publication,{chapter_contents:false,chapter_start_mode:'roadmap'}).chapter.outputs,['presentation']);
  assert.deepEqual(contentsPlan(publication,{}).chapter.outputs,['presentation','document']);
});

test('Chapter references read native choices and refresh after profile and visibility edits',async()=>{
  const t=await setup();
  const profile=t.node('Profile','design-profile');
  const setChoice=(row,key,value)=>{
    const property=t.inv.properties.get(key);
    const choice=spec(key).choices.find(option=>option.key===value);
    row[entityIdent(property)]=entityId(t.inv.choices.get(choice.uuid));
  };
  t.pub[entityIdent(t.inv.properties.get('design_profile'))]=entityId(profile);
  setChoice(profile,'chapter_start_mode','roadmap');
  const read=node=>firstSlideContext(node,t.inv,t.g,{schema});
  const writes=t.g.writes.length;
  assert.deepEqual((await read(t.ch)).chapter,{state:'established',reference:1});
  assert.equal((await read(t.first)).reference,2);
  assert.equal((await read(t.first)).firstSlide,true);
  setChoice(t.ch,'visibility','document');
  assert.deepEqual((await read(t.ch)).chapter,{state:'absent'});
  assert.equal((await read(t.first)).reference,1);
  delete t.ch[entityIdent(t.inv.properties.get('visibility'))];
  t.pub[entityIdent(t.inv.properties.get('design_profile'))]=99999;
  assert.equal((await read(t.ch)).chapter.state,'unresolved');
  assert.equal((await read(t.first)).reference,1);
  assert.equal(t.g.writes.length,writes);
});
