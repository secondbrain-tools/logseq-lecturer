import test from 'node:test';import assert from 'node:assert/strict';
import {nativeFieldsVisible} from '../src/native-properties.js';
test('expanded native properties always override duplicate suppression',()=>{
 assert.equal(nativeFieldsVisible({disclosure:true,manual:false,requested:false}),true);
});
test('collapsed native properties follow the independent manual Native fields preference',()=>{
 assert.equal(nativeFieldsVisible({disclosure:false,manual:true}),true);
 assert.equal(nativeFieldsVisible({disclosure:false,manual:false,requested:true}),false);
});
test('unrecognized disclosure markup preserves an explicit reveal request',()=>{
 assert.equal(nativeFieldsVisible({disclosure:null,requested:true}),true);assert.equal(nativeFieldsVisible({disclosure:null}),true);assert.equal(nativeFieldsVisible({}),false);
});

import {lecturerOnlyNode,hideNativeControls} from '../src/native-properties.js';
function sample(){
 const p={id:20,ident:'plugin.property.logseq-lecturer/logseq_lecturer_author'};
 const t={id:10,'logseq.property.class/properties':[20]};
 const inv={tags:new Map([['publication',t]]),properties:new Map([['author',p]])};
 const node={'block/uuid':'example','block/tags':[10],'block/title':'Test',[p.ident]:'Ada'};
 return{node,inv,t,p};
}
test('redundant native controls require positive Lecturer-only evidence',()=>{
 const {node,inv}=sample();assert.equal(lecturerOnlyNode(node,inv),true);
 assert.equal(hideNativeControls({lecturerOnly:true,disclosure:false}),true);
 assert.equal(hideNativeControls({lecturerOnly:false,disclosure:false}),false);
});
test('an unrelated tag preserves native entry points even without set values',()=>{
 const {node,inv}=sample();node['block/tags'].push(11);assert.equal(lecturerOnlyNode(node,inv),false);
});
test('foreign properties preserve native entry points for empty, null, false and zero values',()=>{
 for(const v of ['',null,false,0,[]]){const{node,inv}=sample();node['user.property/reviewed']=v;assert.equal(lecturerOnlyNode(node,inv),false);}
});
test('unknown plugin fields keep the native controls available',()=>{
 const {node,inv}=sample();node['plugin.property.other/status']='open';assert.equal(lecturerOnlyNode(node,inv),false);
});
test('foreign fields attached to a Lecturer tag are still foreign, even while unset',()=>{
 const {node,inv,t}=sample();t['logseq.property.class/properties'].push(21);assert.equal(lecturerOnlyNode(node,inv),false);
});
test('native safety inspects inherited fields and does not recurse forever',()=>{
 const {node,inv,t}=sample();t['logseq.property.class/extends']=[12];
 inv.tags.set('node',{id:12,'logseq.property.class/extends':[10],'logseq.property.class/properties':[20]});
 assert.equal(lecturerOnlyNode(node,inv),true);
 inv.tags.get('node')['logseq.property.class/properties'].push(777);assert.equal(lecturerOnlyNode(node,inv),false);
});
test('external parent definitions and linked-page property surfaces fail open',()=>{
 const {node,inv,t}=sample();t['logseq.property.class/extends']=[13];assert.equal(lecturerOnlyNode(node,inv),false);
 t['logseq.property.class/extends']=[];node['block/link']={id:42};assert.equal(lecturerOnlyNode(node,inv),false);
});
test('empty metadata, missing inventory, and untagged nodes cannot hide native controls',()=>{
 const{inv}=sample();for(const node of [null,{}, {'block/tags':[]}])assert.equal(lecturerOnlyNode(node,inv),false);
 assert.equal(lecturerOnlyNode(sample().node,{tags:new Map(),properties:new Map()}),false);
});
test('native expansion, manual reveal, uncertain DOM and user settings override compact cleanup',()=>{
 for(const args of [{disclosure:true},{disclosure:null},{manual:true},{requested:true},{foreignRows:true},{enabled:false}])
 assert.equal(hideNativeControls({lecturerOnly:true,...args}),false);
});
