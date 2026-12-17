import test from 'node:test';
import assert from 'node:assert/strict';
import {placePropertyHelp,inputConstraintHelp} from '../src/property-help.js';
const viewport={width:1000,height:700},size={height:240};
const anchor=(left,top,width=140,height=28)=>({left,top,right:left+width,bottom:top+height,width,height});
function check(rect,view=viewport,helpSize=size){
 const box=placePropertyHelp(rect,view,helpSize);assert.ok(box);
 const h=Math.min(helpSize.height,box.maxHeight);assert.ok(box.left>=8);assert.ok(box.top>=8);assert.ok(box.left+box.width<=view.width-8);assert.ok(box.top+h<=view.height-8);
 assert.ok(box.left+box.width<=rect.left||box.left>=rect.right||box.top+h<=rect.top||box.top>=rect.bottom);return box;
}
test('help prefers below, then above, without covering the control',()=>{assert.equal(check(anchor(200,350)).side,'below');assert.equal(check(anchor(200,10)).side,'below');assert.equal(check(anchor(200,620)).side,'above');});
test('Tone help centres on the icon within the protected group and stays inside the viewport',()=>{
 const group=anchor(22,96,690,83);
 for(const width of [44,400]){
  const box=placePropertyHelp(group,viewport,{width,height:106,centerX:543});
  assert.equal(box.left+box.width/2,543);
  assert.equal(box.top,187);
 }
 const edge=placePropertyHelp(group,{width:720,height:700},{width:400,height:106,centerX:693});
 assert.equal(edge.left+edge.width,712);
 const narrow=placePropertyHelp(anchor(10,96,300,83),{width:320,height:700},{width:400,height:106,centerX:30});
 assert.equal(narrow.left,8);
 assert.equal(narrow.width,304);
});
test('help never extends above the tab bar',()=>{
 const rect=anchor(200,620),box=placePropertyHelp(rect,viewport,size,600);
 assert.ok(!box||box.side!=='above','no room between the tab bar and the field');
 const side=placePropertyHelp(anchor(200,300),viewport,{height:500},260);assert.ok(side.top>=268,'side help starts below the tab bar');
});
test('help uses side space when neither vertical space fits',()=>{assert.equal(check(anchor(200,280),viewport,{height:500}).side,'right');assert.equal(check(anchor(760,280),viewport,{height:500}).side,'left');});
test('narrow and short windows constrain help within the viewport',()=>{check(anchor(180,100,110),{width:320,height:240},{height:600});check(anchor(700,300),viewport,{height:2000});});
test('no usable space suppresses the tooltip instead of covering the control',()=>{assert.equal(placePropertyHelp(anchor(8,8,300,100),{width:320,height:116},size),null);});

test('input guidance describes both bounds, one-sided bounds and actual numeric units',()=>{
 assert.equal(inputConstraintHelp({type:'number',label:'Opacity',min:0,max:1}),'Decimal number from 0 to 1 (inclusive).');
 assert.equal(inputConstraintHelp({type:'number',label:'Month',integer:true,min:1,max:12}),'Whole number from 1 to 12 (inclusive).');
 assert.equal(inputConstraintHelp({type:'number',label:'Duration (ms)',min:0}),'Decimal number of at least 0. Unit: milliseconds.');
 assert.equal(inputConstraintHelp({type:'number',label:'Position (%)',min:0,max:100}),'Decimal number from 0 to 100 (inclusive). Unit: percent.');
 assert.match(inputConstraintHelp({validation:'length'}),/2em.*80%.*12px/);
 assert.match(inputConstraintHelp({validation:'length'}),/plain number is read as em/);
 assert.match(inputConstraintHelp({validation:'json-artifact-list'}),/explicitly selects an empty list/);
 assert.equal(inputConstraintHelp({type:'text'}),'');
});
