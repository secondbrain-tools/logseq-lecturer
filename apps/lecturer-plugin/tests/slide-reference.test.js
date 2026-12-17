import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {publicationReferences,formatSlideReference} from '../src/slide-reference.js';
import {createFirstSlideResolver} from '../src/structure-context.js';
const vectors=JSON.parse(fs.readFileSync(new URL('../../../contracts/slide-reference-vectors.json',import.meta.url),'utf8'));
function candidates(tree,path=[],out=[]){
  for(const [i,child] of (tree.children??[]).entries()){
    if(child.kind==='publication')continue;
    const next=[...path,Object.hasOwn(child,'order')?child.order:'a'+String(i).padStart(4,'0')];
    out.push({...child,parent:tree.uuid,path:next,fields:child.fields??{}});
    candidates(child,next,out);
  }
  return out;
}
test('shared Slide reference vectors',()=>{
  assert.ok(vectors.cases.length>=5);
  for(const c of vectors.cases){
    const result=publicationReferences({...c.tree,fields:c.tree.fields??{}},candidates(c.tree).reverse(),c.profile);
    const actual=result&&{slides:Object.fromEntries(result.slides),chapters:Object.fromEntries(result.chapters),firstSlide:result.firstSlide};
    assert.deepEqual(actual,c.invalid?null:{slides:c.expected,chapters:c.chapters,firstSlide:c.firstSlide},c.id);
  }
});
test('duplicate UUIDs invalidate one Lecture',()=>{
  const a={uuid:'a',kind:'slide',parent:'pub',fields:{}};
  assert.equal(publicationReferences({uuid:'pub',fields:{}},[{...a,path:['a']},{...a,path:['b']}]),null);
  assert.equal(formatSlideReference(7),'S7');
});
test('the outline resolver reports each Slide reference in native order',async()=>{
  const inv={tags:new Map([['slide',{id:10}],['publication',{id:11}]])};
  const pub={id:1,'block/tags':[11]},chapter={id:2,uuid:'ch','block/parent':1,'block/order':'b'};
  const slides=[
    {id:21,uuid:'s-late','block/tags':[10],'block/parent':2,'block/order':'b'},
    {id:20,uuid:'s-early','block/tags':[10],'block/parent':2,'block/order':'a'},
    {id:22,uuid:'s-first','block/tags':[10],'block/parent':1,'block/order':'a'},
  ];
  const gateway={taggedNodes:async()=>slides,pull:async id=>({1:pub,2:chapter})[id]??null};
  const resolve=createFirstSlideResolver(inv,gateway);
  assert.deepEqual(await Promise.all(slides.map(async s=>(await resolve(s)).reference)),[3,2,1]);
  assert.equal((await resolve(slides[2])).firstSlide,true);
  assert.equal((await resolve({id:30,'block/tags':[]})).reference,null);
});
test('outline badge shows the Slide reference with an accessible name and respects the setting',async()=>{
  const {slideReferenceBadge}=await import('../src/outline-controls.js');
  const doc={createElement:()=>({attrs:{},setAttribute(k,v){this.attrs[k]=v;},getAttribute(k){return this.attrs[k];}})};
  const slide={types:['slide'],values:{$slideReference:7}};
  const badge=slideReferenceBadge(doc,slide,{});
  assert.equal(badge.textContent,'S7');assert.equal(badge.getAttribute('aria-label'),'Slide reference 7');
  assert.equal(slideReferenceBadge(doc,slide,{showSlideReferences:false}),null);
  assert.equal(slideReferenceBadge(doc,{types:['block'],values:{$slideReference:7}},{}),null);
  assert.equal(slideReferenceBadge(doc,{types:['slide'],values:{$slideReference:null}},{}),null);
});

test('Chapter annotations show only established or unresolved positions',async()=>{
  const {slideReferenceBadge}=await import('../src/outline-controls.js');
  const doc={createElement:()=>({attrs:{},setAttribute(key,value){this.attrs[key]=value;}})};
  const badge=(chapter,settings={})=>slideReferenceBadge(doc,{types:['chapter'],values:{$chapterStartReference:chapter}},settings);
  const known={state:'established',reference:6};
  assert.equal(badge(known).textContent,'Chapter-start slide · S6');
  assert.equal(badge(known).attrs['aria-label'],'Chapter-start slide reference 6');
  const pending=badge({state:'unresolved',reason:'Design profile'});
  assert.equal(pending.textContent,'Chapter-start slide');
  assert.match(pending.attrs['aria-description'],/Design profile/);
  assert.equal(badge({state:'absent'}),null);
  assert.equal(badge(known,{showSlideReferences:false}),null);
});
