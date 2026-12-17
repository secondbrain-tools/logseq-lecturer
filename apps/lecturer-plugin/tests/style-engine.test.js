import test from 'node:test';
import assert from 'node:assert/strict';
import definition from '../config/schema.js';
import styles from '../config/styles.js';
import { resolveSchema } from '../src/model.js';
import { matches, declarations, validateStyles, computeVisual, compileCss, tagKeyClosure, StyleController, cssString } from '../src/style-engine.js';
import { decodePropertyValue } from '../src/api.js';
const schema = await resolveSchema(definition);
const uuid = '11111111-1111-5111-8111-111111111111';

test('local conditional styles resolve canonical choice keys', () => {
  const visual = computeVisual(['block'],{view:'callout',tone:'warning'},schema,styles);
  assert.equal(visual.label,'Callout / Warning'); assert.equal(visual.frame['border-inline-start-width'],'4px');
  assert.ok(visual.frame.padding); // inherited from Block
});
test('slide title and exclusion variants do not hide author content', () => {
  assert.equal(computeVisual(['slide'],{slide_type:'title'},schema,styles).label,'Title slide');
  const excluded = computeVisual(['slide'],{presentation_visibility:'hide'},schema,styles);
  assert.equal(excluded.frame['border-style'],'dashed'); assert.equal(excluded.frame.display,undefined);
});
test('a later matching variant wins deterministically', () => {
  assert.equal(computeVisual(['slide'],{slide_type:'title',slide_layout:'columns'},schema,styles).label,'Slide / columns');
});
test('parent rules apply before child rules even with a larger parent priority', () => {
  const changed = structuredClone(styles); changed.tags.block.priority = 999; changed.tags.block.label = 'Block';
  assert.equal(computeVisual(['quote'],{},schema,changed).label,'Quotation');
});
test('all, any, exists, includes and numeric comparisons', () => {
  assert.ok(matches({all:[{property:'x',gte:2},{property:'list',includes:'a'}]},{x:3,list:['a']}));
  assert.ok(matches({any:[{property:'x',equals:1},{property:'y',exists:false}]},{x:0}));
  assert.equal(matches({property:'x',gt:0},{x:'3'}),false);
  assert.ok(matches({property:'x',exists:true},{x:0}));
  assert.ok(matches({property:'x',exists:true},{x:false}));
});
test('invalid style predicates fail with clear errors', () => {
  for (const when of [{property:'absent',equals:true},{property:'reveal_step',gt:'two'},{all:[],any:[]},{property:'reveal_step',exists:'yes'}]) {
    const changed = structuredClone(styles); changed.tags.slide.variants = [{when,label:'bad'}];
    assert.throws(() => validateStyles(changed,schema));
  }
});
test('CSS is scoped to exact UUID and original-block UUID, not tag display names', () => {
  const css = compileCss([{uuid,tagKeys:['slide'],values:{}}],schema,styles);
  assert.ok(css.includes(`[blockid="${uuid}"]`)); assert.ok(css.includes(`[originalblockid="${uuid}"]`));
  assert.ok(!css.includes('ll.Slide')); assert.ok(!css.includes(':has('));
});
test('identical rules are grouped, and labels can be disabled independently', () => {
  const css = compileCss([{uuid,tagKeys:['slide'],values:{}}],schema,styles,{showLabels:false});
  assert.ok(css.includes('border')); assert.ok(!css.includes('::before'));
});
test('style compilation rejects malformed IDs and URL-bearing declarations', () => {
  assert.throws(() => compileCss([{uuid:'"]{display:none}',tagKeys:['slide'],values:{}}],schema,styles),/Invalid UUID/);
  for (const value of ['url(https://example.com/x)','image-set("https://example.com/x")','red;display:none','</style>']) assert.throws(() => declarations({background:value}));
  assert.throws(() => declarations({'x} body {':'red'}));
});
test('CSS label escaping handles quotes, markup and control characters', () => {
  const result = cssString('"\n</style>'); assert.ok(!result.includes('</style>')); assert.ok(result.includes('\\a ')); assert.ok(result.includes('\\22 '));
});
test('actual external tag subclasses inherit known Lecturer styles', () => {
  assert.deepEqual(new Set(tagKeyClosure([30],new Map([[10,'block'],[20,'callout']]),[[30,20],[20,10]])),new Set(['callout','block']));
});
test('unknown cycles in external tag graph do not recurse forever', () => {
  assert.deepEqual(tagKeyClosure([1],new Map([[2,'block']]),[[1,2],[2,1]]),['block']);
});
test('DB enum entity references decode to canonical keys, not label text', () => {
  const p = schema.properties.find(p => p.key === 'callout_kind');
  assert.equal(decodePropertyValue({'db/id':42},p,new Map([[42,{key:'warning',label:'Renamed'}]])),'warning');
  assert.equal(decodePropertyValue('Warning',p,new Map()),'warning');
});
test('plain numeric values remain literal, even when they match an entity ID', () => {
  const p = schema.properties.find(p => p.key === 'reveal_step');
  assert.equal(decodePropertyValue(42,p,new Map([[42,{key:'warning'}]])),42);
});
test('text ref nodes and multi-select choices are decoded', () => {
  const p = schema.properties.find(p => p.key === 'author');
  assert.equal(decodePropertyValue({'db/id':55},p,new Map(),new Map([[55,{'block/title':'Ada'}]])),'Ada');
  const output = schema.properties.find(p => p.key === 'outputs');
  assert.deepEqual(decodePropertyValue([1,2],output,new Map([[1,{key:'presentation'}],[2,{key:'document'}]])),['presentation','document']);
});
test('clearing styles sends a non-empty replacement to the SDK', () => {
  const calls=[]; const controller = new StyleController({provideStyle:s=>calls.push(s)},null,schema,styles,null,()=>({}));
  controller.clear(); assert.ok(calls[0].style.length); controller.clear(); assert.equal(calls.length,1); controller.dispose();
});
test('late async style result is discarded after invalidation', async () => {
  const calls=[]; let release; const waiting = new Promise(resolve => { release=resolve; });
  const inv={tags:new Map([['slide',{id:100}]]),properties:new Map(),choices:new Map()};
  const gateway={graphToken:async()=> 'graph-a',parentEdges:async()=>[],taggedNodes:async()=>{await waiting;return [{id:3,uuid,'block/tags':[100]}];},pullMany:async()=>[]};
  const controller=new StyleController({provideStyle:s=>calls.push(s)},gateway,schema,styles,async()=>inv,()=>({enableStyles:true,showLabels:true}));
  const refresh=controller.refresh(); await new Promise(resolve=>setImmediate(resolve));
  controller.invalidate(); release(); await refresh;
  assert.ok(calls.every(s=>!s.style.includes('border-radius'))); controller.dispose();
});
