import test from 'node:test';import assert from 'node:assert/strict';
import definition from '../config/schema.js';import {resolveSchema,entityId,entityIdent,entityUuid} from '../src/model.js';
import {MemoryGateway,MemoryStore} from './mock-gateway.js';import {SchemaInstaller} from '../src/installer.js';
import {outlineModel,parseOutlineValue,saveOutlineField} from '../src/outline-fields.js';
import {initializeDefaults} from '../src/authoring-defaults.js';import {labelDecision} from '../src/property-display.js';
import {VisibilityMigration} from '../src/visibility.js';
async function setup(type='slide'){
 const g=new MemoryGateway(),s=await resolveSchema(definition),i=new SchemaInstaller(g,s,new MemoryStore());await i.install('ll.');const inv=await i.inventory();
 const node=g.insert({'block/title':'Content','block/tags':[entityId(inv.tags.get(type))]});
 const choice=(p,key)=>entityId(inv.choices.get(s.properties.find(x=>x.key===p).choices.find(c=>c.key===key).uuid));
 const set=(p,value)=>node[entityIdent(inv.properties.get(p))]=value;
 const model=()=>outlineModel(node,s,inv,g,g.parentEdges());
 // parentEdges is asynchronous; do not use a Promise as an edge list.
 const read=async()=>outlineModel(node,s,inv,g,await g.parentEdges());
 const save=async(key,input,m)=>saveOutlineField({gateway:g,installer:i,schema:s,inv,model:m??await read(),graph:g.token,key,input,visibilityMigration:new VisibilityMigration(i)});
 return {g,s,i,inv,node,choice,set,read,save};
}
test('outline starts with Layout and hides an unconfirmed Slide type; Stack reveals Placement',async()=>{
 const t=await setup();t.set('slide_layout',t.choice('slide_layout','stack'));const m=await t.read();
 assert.deepEqual(m.visible.map(p=>p.key).slice(0,2),['slide_layout','placement']);
 assert.equal(m.visible.some(p=>p.key==='column_tracks'),false);
});
test('Columns and Rows disclose different fields on different nodes without global property changes',async()=>{
 const t=await setup();t.set('slide_layout',t.choice('slide_layout','columns'));const before=t.g.writes.length;
 assert.ok((await t.read()).visible.some(p=>p.key==='column_tracks'));assert.ok(!(await t.read()).visible.some(p=>p.key==='row_tracks'));
 t.set('slide_layout',t.choice('slide_layout','rows'));assert.ok((await t.read()).visible.some(p=>p.key==='row_tracks'));assert.equal(t.g.writes.length,before);
});
test('actual block tags are authoritative, Block type is first, reveal options disclose',async()=>{
 const t=await setup('block');t.set('block_type',t.choice('block_type','group'));t.set('reveal_effect',t.choice('reveal_effect','fade-in'));
 const m=await t.read();assert.equal(m.values.block_type,'block');assert.match(m.conflict,/differs/);
 assert.equal(m.visible[0].key,'block_type');assert.ok(m.visible.some(p=>p.key==='reveal_step'));assert.ok(!m.visible.some(p=>p.key==='callout_kind'));
});
test('inline type edit immediately changes actual tag and native value, retaining unrelated data',async()=>{
 const t=await setup('block');t.node['block/tags'].push(99999);t.set('quote_author','Ada');await t.save('block_type','group');
 const m=await t.read();assert.equal(m.values.block_type,'group');assert.equal(m.conflict,'');assert.ok(!m.visible.some(p=>p.key==='callout_kind'));
 assert.ok(t.node['block/tags'].includes(99999));assert.equal(t.node[entityIdent(t.inv.properties.get('quote_author'))],'Ada');
});
test('Date labels change without changing permanent keys; Generated does not write a timestamp',async()=>{
 const t=await setup('publication');const m=await t.read();assert.equal(m.values.date_mode,'generation');
 assert.equal(t.s.properties.find(p=>p.key==='date_mode').label,'Date');assert.equal(t.s.properties.find(p=>p.key==='publication_date').label,'Custom date');
 assert.equal(m.visible.some(p=>p.key==='publication_date'),false);assert.equal(t.node[entityIdent(t.inv.properties.get('publication_date'))],undefined);
 await t.save('date_mode','fixed');assert.equal((await t.read()).visible.some(p=>p.key==='publication_date'),true);
});
test('switching away from a conditional property retains its stored value',async()=>{
 const t=await setup();t.set('slide_layout',t.choice('slide_layout','columns'));t.set('column_tracks','1fr 2fr');
 await t.save('slide_layout','flow');assert.equal((await t.read()).visible.some(p=>p.key==='column_tracks'),false);
 assert.equal(t.node[entityIdent(t.inv.properties.get('column_tracks'))],'1fr 2fr');
});
test('per-node read-back rejects silent property writes',async()=>{
 const t=await setup();t.g.setValue=async()=>{};await assert.rejects(t.save('slide_layout','columns'),/read-back/);
});
test('inline edits refuse stale fields, missing tags and graph switches',async()=>{
 const t=await setup(),m=await t.read();t.set('slide_layout',t.choice('slide_layout','rows'));
 await assert.rejects(t.save('slide_layout','columns',m),/changed elsewhere/);
 const current=await t.read();t.node['block/tags']=[];await assert.rejects(t.save('slide_layout','columns',current),/node type changed/);
 const a=await setup();await assert.rejects(saveOutlineField({gateway:a.g,installer:a.i,schema:a.s,inv:a.inv,model:await a.read(),graph:'wrong',key:'slide_layout',input:'rows'}),/Graph changed/);
});
test('numeric strings validate ranges and choices use IDs rather than labels',async()=>{
 const t=await setup();const layout=t.s.properties.find(p=>p.key==='slide_layout');assert.deepEqual(parseOutlineValue(layout,'columns',t.inv),{value:t.choice('slide_layout','columns'),entityId:true});
 const step=t.s.properties.find(p=>p.key==='reveal_step');assert.throws(()=>parseOutlineValue(step,'-1',t.inv),/Invalid/);assert.equal(parseOutlineValue(step,'3',t.inv).value,3);
});
test('native empty-placeholder resolves as unset and can receive missing defaults',async()=>{
 const t=await setup('publication'),placeholder=t.g.insert({'db/ident':'logseq.property/empty-placeholder'});
 t.set('outputs',[{'db/id':entityId(placeholder)}]);const before=await t.read();assert.deepEqual(before.values.outputs,[]);
 await initializeDefaults(t.g,await t.i.session(),entityUuid(t.node),t.s,t.inv,['publication']);assert.deepEqual((await t.read()).values.outputs,['presentation','document']);
});
test('old managed Date source/Lecture date labels migrate; custom names do not',()=>{
 const spec=definition.properties.find(p=>p.key==='date_mode');const e={uuid:'x',title:'Date source'};
 assert.equal(labelDecision(spec,e,undefined,[]).action,'rename');assert.equal(labelDecision(spec,{uuid:'x',title:'My date'},undefined,[]).action,'preserve');
 assert.equal(labelDecision(spec,e,undefined,[{uuid:'other',title:'Date'}]).action,'conflict');
});
test('old date choice labels migrate in place; custom choice labels remain',async()=>{
 const t=await setup('publication'),spec=t.s.properties.find(p=>p.key==='date_mode'),generation=t.inv.choices.get(spec.choices[0].uuid),fixed=t.inv.choices.get(spec.choices[1].uuid);
 t.g.get(generation)['block/title']='Date of generation';t.g.get(fixed)['block/title']='My chosen label';const id=entityId(generation),uuid=entityUuid(generation);
 await t.i.install('ll.');const actual=await t.g.byUuid(uuid);assert.equal(entityId(actual),id);assert.equal(actual['block/title'],'Generated');assert.equal((await t.g.byUuid(entityUuid(fixed)))['block/title'],'My chosen label');
});
test('no state mutations occur when rendering multiple different layouts',async()=>{
 const t=await setup(),before=t.g.writes.length;await t.read();await t.read();assert.equal(t.g.writes.length,before);
});
test('empty type-specific Quote, Browser and Output note fields remain discoverable in inline editing',async()=>{
 for(const [type,field]of [['quote','quote_author'],['browser-pane','browser_url'],['output-note','note_outputs']]){
  const t=await setup(type);assert.ok((await t.read()).visible.some(p=>p.key===field));
 }
});
test('layout save verifies only its stored field and returns the confirmed node without querying slide order',async()=>{
 const t=await setup(),baseline=await t.read(),phases=[];
 t.g.taggedNodes=async()=>{throw new Error('Slide order must not block a property save');};
 t.g.pullMany=async()=>{throw new Error('Known choices need no reference lookup');};
 const result=await saveOutlineField({gateway:t.g,installer:t.i,schema:t.s,inv:t.inv,model:baseline,graph:t.g.token,key:'slide_layout',input:'flow',onProgress:p=>phases.push(p)});
 assert.equal(result.node[entityIdent(t.inv.properties.get('slide_layout'))],t.choice('slide_layout','flow'));
 assert.deepEqual(phases,['Writing property','Verifying stored property']);assert.equal(t.i.busy,false);
});
test('an unacknowledged write keeps its lock until the host responds, without retrying',async()=>{
 const t=await setup(),baseline=await t.read(),write=t.g.setValue.bind(t.g);let release,writes=0;
 t.g.setValue=async(...args)=>{writes++;await write(...args);await new Promise(r=>{release=r;});};
 const pending=t.save('slide_layout','flow',baseline);
 while(!release)await new Promise(r=>setImmediate(r));
 assert.equal(t.node[entityIdent(t.inv.properties.get('slide_layout'))],t.choice('slide_layout','flow'));
 assert.equal(t.i.busy,true);assert.equal(writes,1);release();await pending;assert.equal(t.i.busy,false);
});
test('DB numeric value nodes save and reload zero instead of their internal entity ID',async()=>{
 const t=await setup('block'),ident=entityIdent(t.inv.properties.get('reveal_step'));
 const writes=[];
 t.g.setValue=async(uuid,property,value,options)=>{
  writes.push({value,options});
  if(value===null)delete t.node[ident];
  else {const valueNode=t.g.insert({':logseq.property/value':value});t.node[ident]={id:entityId(valueNode)};}
 };
 for(const input of ['0','2','0','']){
  await t.save('reveal_step',input);
  assert.equal((await t.read()).values.reveal_step,input===''?undefined:Number(input));
 }
 assert.deepEqual(writes.map(w=>w.value),[0,2,0,null]);
 assert.ok(writes.every(w=>w.options.entityId===false));
});
test('DB checkbox value nodes preserve false when reread',async()=>{
 const t=await setup('chapter'),ident=entityIdent(t.inv.properties.get('page_break'));
 t.g.setValue=async(uuid,property,value)=>{t.node[ident]={'db/id':entityId(t.g.insert({'logseq.property/value':value}))};};
 await t.save('page_break','false');assert.equal((await t.read()).values.page_break,false);
});

test('untagged Slide content exposes and saves code fields without asserting native type',async()=>{
 const t=await setup();const slide=t.node;
 t.node=t.g.insert({'block/title':'```python\nx=1\n```','block/parent':entityId(slide),'other.plugin/value':'keep'});
 const m=await outlineModel(t.node,t.s,t.inv,t.g,await t.g.parentEdges());
 assert.ok(m);assert.deepEqual(m.types,[]);assert.equal(m.context.kind,'contextual');assert.ok(m.keys.includes('code_line_numbers'));assert.ok(!m.keys.includes('block_type'));
 const save=(key,input,model=m)=>saveOutlineField({gateway:t.g,installer:t.i,schema:t.s,inv:t.inv,model,graph:t.g.token,key,input});
 await save('code_line_numbers',false);
 assert.equal(t.node[entityIdent(t.inv.properties.get('code_line_numbers'))],false);assert.equal(t.node['block/tags'],undefined);assert.equal(t.node['other.plugin/value'],'keep');
 const fresh=await outlineModel(t.node,t.s,t.inv,t.g,await t.g.parentEdges());
 await save('code_line_numbers',null,fresh);assert.equal(t.node[entityIdent(t.inv.properties.get('code_line_numbers'))],undefined);
 delete t.node['block/parent'];const before=t.g.writes.length;
 await assert.rejects(save('code_highlights','1',fresh),/context|type changed/i);assert.equal(t.g.writes.length,before);
});
test('contextual saves reject content changes, schema changes and ambiguous writes without retry',async()=>{
 const t=await setup();const n=t.g.insert({'block/title':'```js\nx=1\n```','block/parent':entityId(t.node)});
 const m=await outlineModel(n,t.s,t.inv,t.g,await t.g.parentEdges());
 const save=(key,input)=>saveOutlineField({gateway:t.g,installer:t.i,schema:t.s,inv:t.inv,model:m,graph:t.g.token,key,input});
 n['block/title']='plain text';await assert.rejects(save('code_line_numbers',true),/applicable|content/i);
 n['block/title']='```js\nx=1\n```';let calls=0;t.g.setValue=async()=>{calls++;throw Error('transport timeout');};
 await assert.rejects(save('code_line_numbers',true),/timeout/);assert.equal(calls,1);
 t.g.entities.delete(entityId(t.inv.properties.get('code_line_numbers')));await assert.rejects(save('code_line_numbers',true),/schema|definition/i);
});
test('contextual edits preserve an external value and reject another graph or removed Slide definition',async()=>{
 const t=await setup();const n=t.g.insert({'block/title':'native code',':logseq.property.node/display-type':'code','block/parent':entityId(t.node)});
 const model=await outlineModel(n,t.s,t.inv,t.g,await t.g.parentEdges()),property=t.inv.properties.get('code_highlights');
 const args={gateway:t.g,installer:t.i,schema:t.s,inv:t.inv,model,graph:t.g.token,key:'code_highlights',input:'1'};
 n[entityIdent(property)]='2';const before=t.g.writes.length;
 await assert.rejects(saveOutlineField(args),/changed elsewhere/);assert.equal(n[entityIdent(property)],'2');assert.equal(t.g.writes.length,before);
 await assert.rejects(saveOutlineField({...args,graph:'another'}),/Graph changed/);
 delete n[entityIdent(property)];t.g.entities.delete(entityId(t.inv.tags.get('slide')));
 await assert.rejects(saveOutlineField(args),/Slide schema/);
});
test('contextual concurrency compares decoded value-node content, not only its stable entity ID',async()=>{
 const t=await setup(),value=t.g.insert({'logseq.property/value':'1'});
 const ident=entityIdent(t.inv.properties.get('code_highlights'));
 const n=t.g.insert({'block/title':'```js\nx=1\nx=2\n```','block/parent':entityId(t.node),[ident]:{'db/id':entityId(value)}});
 const model=await outlineModel(n,t.s,t.inv,t.g,await t.g.parentEdges());
 assert.equal(model.storedValues.code_highlights,'1');value['logseq.property/value']='2';const before=t.g.writes.length;
 await assert.rejects(saveOutlineField({gateway:t.g,installer:t.i,schema:t.s,inv:t.inv,model,graph:t.g.token,key:'code_highlights',input:'1-2'}),/changed elsewhere/);
 assert.equal(value['logseq.property/value'],'2');assert.equal(t.g.writes.length,before);
});

test('plain descendants have no entry and old generic properties are preserved but never writable contextually',async()=>{
 const t=await setup('table'),n=t.g.insert({'block/title':'ordinary list item','block/parent':entityId(t.node)});
 const slide=t.g.insert({'block/title':'Slide','block/tags':[entityId(t.inv.tags.get('slide'))]});t.node['block/parent']=entityId(slide);
 const model=()=>outlineModel(n,t.s,t.inv,t.g,[]);
 assert.equal(await model(),null);
 n['block/title']='```js\nx=1\n```';
 const ident=entityIdent(t.inv.properties.get('reveal_step'));n[ident]=2;
 const m=await model();assert.ok(m);assert.equal(m.keys.includes('reveal_step'),false);
 const before=t.g.writes.length;
 for(const key of ['reveal_step','visibility','figure_caption'])await assert.rejects(saveOutlineField({gateway:t.g,installer:t.i,schema:t.s,inv:t.inv,model:m,graph:t.g.token,key,input:key==='reveal_step'?'3':'x'}),/content|context|type changed/i);
 assert.equal(t.g.writes.length,before);assert.equal(n[ident],2);
 n['block/title']='ordinary text';assert.equal(await model(),null);
 await assert.rejects(saveOutlineField({gateway:t.g,installer:t.i,schema:t.s,inv:t.inv,model:m,graph:t.g.token,key:'code_highlights',input:null}),/content|context|type changed/i);
 assert.equal(n[ident],2);
});
test('Markdown tables expose only caption fields while tagged Table retains its existing editor',async()=>{
 const t=await setup(),n=t.g.insert({'block/title':'| A | B |\n| --- | --- |\n| 1 | 2 |','block/parent':entityId(t.node)});
 const m=await outlineModel(n,t.s,t.inv,t.g,[]);
 assert.deepEqual(new Set(m.keys),new Set(['figure_caption','presentation_figure_caption','document_figure_caption','figure_label','figure_reference']));
 await saveOutlineField({gateway:t.g,installer:t.i,schema:t.s,inv:t.inv,model:m,graph:t.g.token,key:'figure_caption',input:'Results'});
 assert.equal(n[entityIdent(t.inv.properties.get('figure_caption'))],'Results');assert.equal(n['block/tags'],undefined);
 const table=await setup('table'),tagged=await table.read();assert.equal(tagged.context.kind,'tagged');
 assert.ok(tagged.keys.includes('figure_caption'));assert.ok(tagged.keys.includes('table_orientation'));assert.ok(tagged.keys.includes('visibility'));
});

test('contextual search, presets and summaries cannot reintroduce general fields',async()=>{
 const {ribbonModel}=await import('../src/ribbon-model.js');
 const {compactValues}=await import('../src/compact-values.js');
 const {availablePresets}=await import('../src/authoring-presets.js');
 const t=await setup(),n=t.g.insert({'block/title':'```js\nx=1\n```','block/parent':entityId(t.node)});
 n[entityIdent(t.inv.properties.get('code_highlights'))]='1';n[entityIdent(t.inv.properties.get('reveal_step'))]=3;
 const m=await outlineModel(n,t.s,t.inv,t.g,[]),ribbon=ribbonModel(t.s,m,{showAll:true});
 assert.deepEqual(new Set(ribbon.search.map(f=>f.property.key)),new Set(m.keys));
 assert.equal(ribbon.tabs.some(t=>['behavior','layout','appearance','spacing','text'].includes(t.key)),false);
 assert.deepEqual(compactValues(m,t.inv).map(v=>v.key),['code_highlights']);
 assert.deepEqual(availablePresets(t.s,m),[]);
});

test('a block that links a native asset block has the media fields of that asset',async()=>{
 // slide-context-formatting, "Treat a link to a native asset block as its media".
 const t=await setup();
 const asset=t.g.insert({'block/title':'grid.png','logseq.property.asset/type':'png'});
 const link=t.g.insert({'block/title':`[A grid of squares]([[${entityUuid(asset)}]])`,'block/parent':entityId(t.node),'block/refs':[entityId(asset)]});
 const before=t.g.writes.length;
 const m=await outlineModel(link,t.s,t.inv,t.g,await t.g.parentEdges());
 assert.ok(m,'the linking block has Lecturer controls');
 assert.deepEqual(m.values.$content,['image']);
 for(const key of ['presentation_media_size','media_border','figure_caption'])assert.ok(m.keys.includes(key),key);
 assert.equal(t.g.writes.length,before);
 // A captioned asset block is a figure: a link to it is a reference, not media.
 asset[entityIdent(t.inv.properties.get('figure_caption'))]='The plugin edits the graph.';
 assert.equal(await outlineModel(link,t.s,t.inv,t.g,await t.g.parentEdges()),null);
 // A tag of the block is not a linked asset.
 const tagged=t.g.insert({'block/title':'Plain text','block/parent':entityId(t.node),'block/refs':[entityId(t.inv.tags.get('slide'))]});
 assert.equal(await outlineModel(tagged,t.s,t.inv,t.g,await t.g.parentEdges()),null);
});
test('a parent read that fails while Logseq is busy is an error, not "no controls"',async()=>{
 // todo.md P7: a timed-out read of the parent must not become the answer for the block.
 const t=await setup();const slide=t.node;
 const child=t.g.insert({'block/title':'```python\nx=1\n```','block/parent':entityId(slide)});
 const pull=t.g.pull.bind(t.g);t.g.pull=async()=>{throw new Error('DB.datascriptQuery did not respond within 8000 ms. The UI remains available; check Diagnostics.');};
 await assert.rejects(outlineModel(child,t.s,t.inv,t.g,await t.g.parentEdges()),/did not respond within/);
 t.g.pull=pull;
 assert.equal((await outlineModel(child,t.s,t.inv,t.g,await t.g.parentEdges())).context.kind,'contextual');
 // A parent that cannot exist stays a settled answer.
 const orphan=t.g.insert({'block/title':'```python\nx=1\n```'});
 assert.equal(await outlineModel(orphan,t.s,t.inv,t.g,await t.g.parentEdges()),null);
});

test('only direct Browser entries can save locks and changing the owner invalidates the edit',async()=>{
 const {g,node,inv,read,save}=await setup('group');
 const owner=g.insert({'block/title':'Browser','block/tags':[entityId(inv.tags.get('browser'))]});
 assert.ok(!(await read()).visible.some(p=>p.key==='browser_locked'));
 node['block/parent']={id:entityId(owner)};
 const model=await read();
 assert.ok(model.visible.some(p=>p.key==='browser_locked'));
 assert.equal((await save('browser_locked',true,model)).stored,true);
 const stale=await read();
 delete node['block/parent'];
 await assert.rejects(save('browser_locked',false,stale),/Browser placement/);
});

test('Tab only requires unlocking first and an existing conflicting lock stays editable',async()=>{
 const {g,node,inv,read,save,set,choice}=await setup('browser-pane');
 const owner=g.insert({'block/title':'Browser','block/tags':[entityId(inv.tags.get('browser'))]});
 node['block/parent']={id:entityId(owner)};
 await save('browser_locked',true);
 await assert.rejects(save('browser_initial','tab'),/Unlock/);
 set('browser_initial',choice('browser_initial','tab'));
 assert.ok((await read()).visible.some(p=>p.key==='browser_locked'));
 await save('browser_locked',false);
 await assert.rejects(save('browser_locked',true),/Browser placement|Tab only/);
 assert.equal((await save('browser_initial','tab')).stored,'tab');
});
