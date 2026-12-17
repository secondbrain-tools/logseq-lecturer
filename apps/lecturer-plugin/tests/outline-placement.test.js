import test from 'node:test';
import assert from 'node:assert/strict';
import {headerPlaced,placedBefore} from '../src/outline-host.js';

// A minimal element tree with the members the placement rules read.
function element(...classes){
  const node={classList:{contains:name=>classes.includes(name)},children:[],parentElement:null,
    get nextElementSibling(){const siblings=node.parentElement?.children??[];return siblings[siblings.indexOf(node)+1]??null;},
    contains:other=>{for(let n=other;n;n=n.parentElement)if(n===node)return true;return false;},
    detach(){const siblings=node.parentElement?.children;if(siblings)siblings.splice(siblings.indexOf(node),1);node.parentElement=null;},
    prepend(child){child.detach();node.children.unshift(child);child.parentElement=node;node.moves=(node.moves??0)+1;},
    append(child){child.detach();node.children.push(child);child.parentElement=node;},
    before(child){child.detach();const siblings=node.parentElement.children;siblings.splice(siblings.indexOf(node),0,child);child.parentElement=node.parentElement;node.parentElement.moves=(node.parentElement.moves??0)+1;}};
  return node;
}
// A block as Logseq 2.0.2 renders it.
function block(){
  const host=element('ls-block'),main=element('block-main-container'),indent=element('ls-block-content-indent'),area=element('block-children-container');
  for(const part of [main,indent,area])host.append(part);
  return {host,main,indent,area};
}
const strictHeader=(host,root,guide)=>host.contains(root)&&host.children.find(n=>!n.classList.contains(guide))===root;
const strictHint=(hint,area)=>hint.nextElementSibling===area;
// Two extensions that each react to every change of the other, as their mutation observers do.
function settle(host,turns,limit=50){
  for(let round=0;round<limit;round++){const before=host.moves??0;for(const turn of turns)turn();if((host.moves??0)===before)return round;}
  return Infinity;
}

test('a header above the native content is placed, wherever another extension puts its own',()=>{
  const {host,main,indent}=block(),root=element('ll-outline-controls'),foreign=element('lp-outline-controls'),guide=element('ll-layout-guide');
  assert.equal(headerPlaced(host,root,'ll-layout-guide'),false);
  host.prepend(root);assert.equal(headerPlaced(host,root,'ll-layout-guide'),true);
  host.prepend(foreign);assert.equal(headerPlaced(host,root,'ll-layout-guide'),true);
  host.prepend(guide);assert.equal(headerPlaced(host,root,'ll-layout-guide'),true);
  // Negative controls: below native content, or inside another element.
  indent.before(root);assert.equal(headerPlaced(host,root,'ll-layout-guide'),false);
  main.append(root);assert.equal(headerPlaced(host,root,'ll-layout-guide'),false);
});

test('a block without a known native part keeps the first-child rule',()=>{
  const host=element('ls-block'),other=element('unknown'),root=element('ll-outline-controls'),guide=element('ll-layout-guide');
  host.append(other);host.append(root);assert.equal(headerPlaced(host,root,'ll-layout-guide'),false);
  host.prepend(root);host.prepend(guide);assert.equal(headerPlaced(host,root,'ll-layout-guide'),true);
  assert.equal(headerPlaced({contains:()=>true},root,'ll-layout-guide'),true);
  assert.equal(headerPlaced({contains:()=>false},root,'ll-layout-guide'),false);
});

test('the fallback hint may share its place before the child area',()=>{
  const {host,main,area}=block(),hint=element('ll-document-fallback'),foreign=element('lp-document-fallback');
  assert.equal(placedBefore(hint,area),false);
  area.before(hint);assert.equal(placedBefore(hint,area),true);
  area.before(foreign);assert.equal(placedBefore(hint,area),true);
  // Negative controls: a native part in between, another parent, after the anchor.
  main.before(hint);assert.equal(placedBefore(hint,area),false);
  main.append(hint);assert.equal(placedBefore(hint,area),false);
  host.append(hint);assert.equal(placedBefore(hint,area),false);
  assert.equal(placedBefore(null,area),false);assert.equal(placedBefore(hint,null),false);
});

test('Lecturer and an extension that insists on the first position come to rest',()=>{
  const {host,area}=block(),ours=element('ll-outline-controls'),theirs=element('lp-outline-controls');
  const ourHint=element('ll-document-fallback'),theirHint=element('lp-document-fallback');
  const publisher=()=>{if(!strictHeader(host,theirs,'lp-layout-guide'))host.prepend(theirs);if(!strictHint(theirHint,area))area.before(theirHint);};
  const lecturer=()=>{if(!headerPlaced(host,ours,'ll-layout-guide'))host.prepend(ours);if(!placedBefore(ourHint,area))area.before(ourHint);};
  assert.ok(settle(host,[publisher,lecturer])<=2);
  assert.ok(headerPlaced(host,ours,'ll-layout-guide')&&strictHeader(host,theirs,'lp-layout-guide'));
  assert.ok(placedBefore(ourHint,area)&&strictHint(theirHint,area));
  // Negative control: with the earlier strict rules on both sides the two never come to rest.
  const first=block(),a=element('ll-outline-controls'),b=element('lp-outline-controls');
  assert.equal(settle(first.host,[()=>{if(!strictHeader(first.host,a,'ll-layout-guide'))first.host.prepend(a);},()=>{if(!strictHeader(first.host,b,'lp-layout-guide'))first.host.prepend(b);}]),Infinity);
  const second=block(),c=element('ll-document-fallback'),d=element('lp-document-fallback');
  assert.equal(settle(second.host,[()=>{if(!strictHint(c,second.area))second.area.before(c);},()=>{if(!strictHint(d,second.area))second.area.before(d);}]),Infinity);
});
