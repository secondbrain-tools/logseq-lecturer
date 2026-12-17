import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveFormattingContext,contextualFieldKeys} from '../src/formatting-context.js';
import definition from '../config/schema.js';
const inv={tags:new Map([['slide',{'db/id':1}],['publication',{'db/id':2}],['chapter',{'db/id':3}]])};
const slide={'db/id':10,'block/tags':[1]},publication={'db/id':11,'block/tags':[2]};
const node=parent=>({'db/id':20,'block/parent':parent,'block/title':'```python\nx=1\n```'});
async function resolve(n,rows=new Map([[10,slide],[11,publication]]),options={}){return resolveFormattingContext(n,inv,[],{pull:async id=>rows.get(id)},options);}
test('actual direct/nested containment permits formatting without tags',async()=>{
 assert.equal((await resolve(node(10))).kind,'contextual');
 assert.equal((await resolve(node(12),new Map([[12,{'db/id':12,'block/parent':10}],[10,slide]]))).slideId,10);
 const keys=contextualFieldKeys(definition,{$content:['code']});assert.ok(keys.includes('code_line_numbers'));assert.ok(!keys.includes('block_type'));
});
test('references, page fallback and outer slides beyond Lecture do not grant context',async()=>{
 for(const n of [node(undefined),{...node(undefined),'block/refs':[10]},{...node(undefined),'block/page':10}])assert.equal((await resolve(n)).kind,'unavailable');
 assert.equal((await resolve(node(11),new Map([[11,{...publication,'block/parent':10}],[10,slide]]))).kind,'unavailable');
});
test('missing, ambiguous, cyclic, failed and excessive ancestry fails closed',async()=>{
 assert.equal((await resolve(node(99))).kind,'unavailable');
 assert.equal((await resolve(node([10,11]))).kind,'unavailable');
 assert.equal((await resolve(node(20),new Map([[20,node(20)]]))).kind,'unavailable');
 assert.equal((await resolveFormattingContext(node(10),inv,[],{pull:async()=>{throw Error('offline');}})).kind,'unavailable');
 assert.equal((await resolve(node(12),new Map([[12,{'db/id':12,'block/parent':10}],[10,slide]]),{maxDepth:1})).kind,'unavailable');
});
test('tag inheritance recognizes exact Slide identity and conflicting structure fails closed',async()=>{
 const rows=new Map([[10,{'db/id':10,'block/tags':[8]}]]);
 assert.equal((await resolveFormattingContext(node(10),inv,[[8,1]],{pull:async id=>rows.get(id)})).kind,'contextual');
 assert.equal((await resolve(node(10),new Map([[10,{'db/id':10,'block/tags':[1,2]}]]))).kind,'unavailable');
});

test('own content selects exact contract-compatible groups without generic Block fields',()=>{
 const keys=(...kinds)=>contextualFieldKeys(definition,{$content:kinds});
 assert.deepEqual(keys('code').sort(),['code_line_numbers','code_highlights','code_width','code_max_height','code_break_lines'].sort());
 for(const kinds of [[],['math'],['unknown']])assert.deepEqual(keys(...kinds),[]);
 const caption=['figure_caption','presentation_figure_caption','document_figure_caption','figure_label','figure_reference'];
 assert.deepEqual(keys('table').sort(),caption.sort());
 for(const kind of ['image','diagram'])for(const key of caption)assert.ok(keys(kind).includes(key));
 assert.ok(keys('image').includes('lightbox'));assert.ok(!keys('video').includes('lightbox'));
 assert.ok(keys('video').includes('video_loop'));assert.ok(!keys('image').includes('video_loop'));
 assert.ok(keys('diagram').includes('drawio_duration'));assert.ok(!keys('image').includes('drawio_duration'));
 assert.deepEqual(new Set(keys('code','image')),new Set([...keys('code'),...keys('image')]));
 for(const kind of ['code','image','video','diagram','table'])for(const key of ['visibility','reveal_step','reveal_effect','child_reveal','sequence_mode','animation_duration','figure_all_columns','font_scale','block_type'])assert.ok(!keys(kind).includes(key),kind+': '+key);
});
