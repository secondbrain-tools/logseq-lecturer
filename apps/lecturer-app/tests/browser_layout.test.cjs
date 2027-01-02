const test = require('node:test');
const assert = require('node:assert/strict');
require('../app/renderer/resources/runtime/browser-layout.js');
const {transition, initial, leaves, allowed, presets} = global.LecturerBrowserLayout;
const tabs=['Editor','Sampling','Console','Docs'];
const start=()=>initial({tabs,entries:Object.fromEntries(tabs.map(label=>[label,{label,count:1}])),locks:['Editor'],
  tree:{axis:'columns',children:tabs.slice(0,2),weights:[3,2]},display:'browser'});
const place=(direction)=>({type:'place',source:'Console',target:'Sampling',direction});
for (const direction of ['Left','Right','Above','Below']) test('place or move '+direction,()=>{
  const before=start(), next=transition(before,place(direction));
  assert.equal(next.tree.children[1].axis,['Left','Right'].includes(direction)?'columns':'rows');
  assert.deepEqual(next.tree.weights,[3,2]);
  assert.deepEqual(leaves(next.tree),['Editor',...(['Left','Above'].includes(direction)?['Console','Sampling']:['Sampling','Console'])]);
  assert.deepEqual(transition(next,place(direction)).tree,next.tree);
  assert.equal(allowed(next,{...place(direction),source:'Docs'}),false);
  assert.equal(allowed(next,{...place(direction),source:'Editor'}),false);
  assert.deepEqual(before,start());
});
test('all presets preserve locked membership and restore unmodified input',()=>{
  for (const name of presets) {
    const next=transition(start(),{type:'preset',name});
    assert.equal(leaves(next.tree)[0],'Editor');
    assert.equal(leaves(next.tree).length,name.startsWith('Two')?2:3);
  }
  const both=transition(start(),{type:'lock',target:'Sampling'});
  assert.throws(()=>transition(both,{type:'select',source:'Docs'}),/Unlock/);
  assert.equal(allowed(both,{type:'group',target:'Sampling',region:0}),false);
  assert.equal(allowed(both,{type:'remove',target:'Editor'}),false);
});
test('resize, group, swap, replace a group as one and reopen its saved subtree',()=>{
  let s=transition(start(),place('Below'));
  const step = command => {s=transition(s,command);};
  step({type:'resize',path:[1],index:0,ratio:.7});
  step({type:'swap',target:'Sampling',source:'Console'});
  const old=structuredClone(s.tree);
  step({type:'group',region:0});
  const group=s.active;
  step({type:'select',source:'Docs'});
  assert.deepEqual(leaves(s.tree),['Editor','Docs']);
  step({type:'select',source:group});
  step({type:'ungroup'});
  assert.deepEqual(s.tree,old);
});
test('a move cannot displace a lock or reset the ratio of the same split',()=>{
  const move={type:'place',source:'Sampling',target:'Editor'};
  for (const direction of ['Left','Above'])
    assert.equal(allowed(start(),{...move,direction}),false);
  assert.deepEqual(transition(start(),{...move,direction:'Right'}).tree,start().tree);
  const unlocked=transition(start(),{type:'lock',target:'Editor'});
  assert.deepEqual(leaves(transition(unlocked,{...move,direction:'Left'}).tree),['Sampling','Editor']);
  const middle=transition(transition(unlocked,{type:'preset',name:'Three columns'}),{type:'lock',target:'Sampling'});
  assert.equal(allowed(middle,{...move,source:'Console',direction:'Right'}),false);
});

require('../app/renderer/resources/runtime/browser-controller.js');
test('the presenter can only navigate to an explicit HTTP(S) destination without credentials',()=>{
  const requests=[], messages=[];
  const controller=global.LecturerBrowserController(global.LecturerBrowserLayout,start(),{
    navigate:(...args)=>requests.push(args),message:text=>messages.push(text)
  });
  const edit=url=>controller.dispatch({type:'navigate',page:'Sampling',url});
  for (const invalid of ['javascript:alert(1)','file:///tmp/x','data:text/html,test','http://name:password@host',
    'https://example.net:99999','http://127.0.0.999','http://a|b','https://bad host','https://bad..host','https:///path','http://host:0','/relative','']) {
    assert.equal(edit(invalid),false);
  }
  assert.equal(requests.length,0);
  assert.ok(messages.every(text=>text.includes('HTTP')));
  assert.equal(edit(' http://localhost:5174/plot?rate=2#samples '),true);
  assert.equal(requests[0][2].href,'http://localhost:5174/plot?rate=2#samples');
  assert.equal(edit('https://[::1]:8080/'),true);
});
