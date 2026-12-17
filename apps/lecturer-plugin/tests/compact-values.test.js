import test from 'node:test';import assert from 'node:assert/strict';
import definition from '../config/schema.js';import {resolveSchema,entityId,entityIdent} from '../src/model.js';
import {MemoryGateway,MemoryStore} from './mock-gateway.js';import {SchemaInstaller} from '../src/installer.js';
import {outlineModel} from '../src/outline-fields.js';import {compactValues,hasStoredValue,displayStoredValue} from '../src/compact-values.js';
async function setup(type='slide'){
 const g=new MemoryGateway(),schema=await resolveSchema(definition),installer=new SchemaInstaller(g,schema,new MemoryStore());await installer.install('ll.');const inv=await installer.inventory();
 const node=g.insert({'block/title':'Example','block/tags':[entityId(inv.tags.get(type))]});
 const put=(key,value)=>node[entityIdent(inv.properties.get(key))]=value;
 const choice=(key,value)=>entityId(inv.choices.get(schema.properties.find(p=>p.key===key).choices.find(c=>c.key===value).uuid));
 return {g,schema,inv,node,put,choice,read:async()=>outlineModel(node,schema,inv,g,await g.parentEdges())};
}
test('minimal values preserve zero and false, omit only empty values',()=>{
 for(const v of [undefined,null,'','  ',[],['','  ']])assert.equal(hasStoredValue(v),false);
 for(const v of [0,false,'0',[0],[false]])assert.equal(hasStoredValue(v),true);
});
test('an empty publication does not invent Generated or defaults in the summary',async()=>{
 const t=await setup('publication'),model=await t.read();assert.equal(model.values.date_mode,'generation');assert.equal(model.storedValues.date_mode,undefined);assert.deepEqual(compactValues(model,t.inv),[]);
});
test('only stored relevant fields appear in importance order',async()=>{
 const t=await setup();t.put('slide_layout',t.choice('slide_layout','columns'));t.put('slide_type',t.choice('slide_type','standard'));t.put('column_tracks','1fr 2fr');t.put('row_tracks','auto 1fr');
 const summary=compactValues(await t.read(),t.inv);assert.deepEqual(summary.map(p=>p.key),['slide_layout','column_tracks']);assert.equal(summary[0].text,'Columns');
});
test('stored advanced values are included; empty inline essentials are omitted',async()=>{
 const t=await setup();t.put('transition',t.choice('transition','zoom'));const s=compactValues(await t.read(),t.inv);assert.deepEqual(s.map(p=>p.key),['transition']);assert.equal(s[0].text,'Zoom');
});
test('multi-select uses readable labels and supports customized choice names',async()=>{
 const t=await setup('publication');t.put('outputs',[t.choice('outputs','presentation'),t.choice('outputs','document')]);
 const p=t.schema.properties.find(p=>p.key==='outputs');const e=t.inv.choices.get(p.choices[0].uuid);e['block/title']='Slides';
 assert.equal(compactValues(await t.read(),t.inv)[0].text,'Slides, Document');
});
test('no native Block type value means no fabricated Text value in summary',async()=>{
 const t=await setup('block'),model=await t.read();assert.equal(model.values.block_type,'block');assert.deepEqual(compactValues(model,t.inv),[]);
});
test('conflicting native type remains an explicit stored value, not a silent tag change',async()=>{
 const t=await setup('block');t.put('block_type',t.choice('block_type','group'));const model=await t.read(),writes=t.g.writes.length;
 assert.match(model.conflict,/differs/);assert.equal(compactValues(model,t.inv)[0].text,'Group');assert.equal(model.values.block_type,'block');assert.equal(t.g.writes.length,writes);
});
test('custom-date summary uses stored date only when its mode is relevant',async()=>{
 const t=await setup('publication'),date=t.g.insert({'block/title':'2026-12-12','block/journal-day':20261212});t.put('publication_date',entityId(date));t.put('date_mode',t.choice('date_mode','generation'));
 assert.deepEqual(compactValues(await t.read(),t.inv).map(p=>p.text),['Generated']);t.put('date_mode',t.choice('date_mode','fixed'));
 assert.deepEqual(compactValues(await t.read(),t.inv).map(p=>p.text),['Custom','2026-12-12']);
});
test('boolean display is explicit and text is not HTML interpreted',()=>{
 assert.equal(displayStoredValue({type:'checkbox'},false,{}),'No');assert.equal(displayStoredValue({type:'number'},0,{}),'0');assert.equal(displayStoredValue({type:'default'},'<img onerror=evil>',{}),'<img onerror=evil>');
});
