import test from 'node:test';
import assert from 'node:assert/strict';
import {parseStructuralTagList,StructuralTagResolver} from '../src/native-structural-tags.js';
import {assessLecturerOnlyNode,assessNativeControls} from '../src/native-properties.js';
import {enrichIdentityReasons,reasonText,formatNativeDiagnostics} from '../src/native-diagnostics.js';
const PROPS='logseq.property.class/properties',PARENTS='logseq.property.class/extends';
function sample(){
  const page={id:91,ident:'logseq.class/Page',title:'PRIVATE PAGE TYPE', [PROPS]:[]};
  const root={id:92,ident:'logseq.class/Root',title:'PRIVATE ROOT TYPE',[PROPS]:[]};
  const base={id:10,ident:'plugin.class.logseq-lecturer/llNode',[PARENTS]:[92]};
  const tag={id:11,ident:'plugin.class.logseq-lecturer/lpPublication',[PARENTS]:[10],[PROPS]:[20]};
  const field={id:20,ident:'plugin.property.logseq-lecturer/outputs'};
  const node={id:100,'block/tags':[11,91],title:'SECRET CONTENT',[field.ident]:'SECRET VALUE'};
  const inv={tags:new Map([['node',base],['publication',tag]]),properties:new Map([['outputs',field]])};
  const entities=new Map([page,root,base,tag,field,node].map(x=>[x.id,x]));
  const calls=[],gateway={pullMany:async ids=>{calls.push(ids);return ids.map(id=>entities.get(id)).filter(Boolean).map(e=>structuredClone(e));}};
  async function assess(setting,options){const resolver=new StructuralTagResolver(gateway,inv.tags,setting,options);const structuralContext=await resolver.resolveForNode(node);return assessLecturerOnlyNode(node,{...inv,structuralContext});}
  return{node,inv,page,root,base,tag,field,entities,calls,gateway,assess};
}
test('structural defaults name exactly Page and Root, blank restores strict mode',()=>{
 assert.deepEqual(parseStructuralTagList(undefined),['logseq.class/Page','logseq.class/Root']);assert.deepEqual(parseStructuralTagList('  '),[]);
 assert.deepEqual(parseStructuralTagList(':logseq.class/Page,logseq.class/Root\nlogseq.class/Page'),['logseq.class/Page','logseq.class/Root']);
});
test('reject display names, wildcards, other namespaces and malformed lists',()=>{
 for(const value of ['Page','logseq.class/*','user.class/Page','plugin.class.any/Root','logseq.class/Page\n*',null,17,[false]])assert.throws(()=>parseStructuralTagList(value));
 assert.throws(()=>parseStructuralTagList(Array.from({length:65},(_,i)=>'logseq.class/T'+i)),/maximum 64/);
});
test('reported Page + ll.Node -> Root case becomes eligible, no graph edits',async()=>{
 const s=sample(),before=structuredClone(s.entities);const r=await s.assess();
 assert.equal(r.lecturerOnly,true);assert.deepEqual(r.reasons,[]);
 assert.deepEqual(new Set(r.structural.recognized.map(x=>x.ident)),new Set(['logseq.class/Page','logseq.class/Root']));
 assert.deepEqual(s.entities,before);
});
test('Page-only list leaves Root as a separate blocker',async()=>{
 const r=await sample().assess('logseq.class/Page');assert.equal(r.lecturerOnly,false);
 assert.ok(r.reasons.some(x=>x.code==='unmanaged-parent-tag'&&x.entityId===92));
});
test('Root-only list still blocks the native Page membership',async()=>{
 const r=await sample().assess('logseq.class/Root');assert.equal(r.lecturerOnly,false);assert.ok(r.reasons.some(x=>x.code==='unmanaged-tag'&&x.entityId===91));
});
test('empty list reproduces both reported blockers',async()=>{
 const r=await sample().assess('');assert.equal(r.lecturerOnly,false);assert.equal(r.reasons.length,2);assert.equal(r.structural.recognized.length,0);
});
test('a user tag named Page is not equivalent to logseq.class/Page',async()=>{
 const s=sample();s.page.ident='user.class/Page';s.page.title='Page';assert.equal((await s.assess()).lecturerOnly,false);
});
test('allowlisted tags alone do not authorize compacting a non-Lecturer page',async()=>{
 const s=sample();s.node['block/tags']=[91];const r=await s.assess();assert.equal(r.lecturerOnly,false);assert.ok(r.reasons.some(x=>x.code==='no-recognized-tags'));
});
test('unset foreign fields on Page and Root remain blockers',async()=>{
 for(const owner of ['page','root']){const s=sample();s[owner][PROPS]=[500];const r=await s.assess();assert.equal(r.lecturerOnly,false);assert.ok(r.reasons.some(x=>x.code==='structural-tag-property'&&x.ownerId===s[owner].id));}
});
test('custom parent below allowlisted Root remains a blocker',async()=>{
 const s=sample();s.root[PARENTS]=[501];s.entities.set(501,{id:501,ident:'user.class/MyRoot'});
 const r=await s.assess();assert.equal(r.lecturerOnly,false);assert.ok(r.reasons.some(x=>x.code==='unmanaged-parent-tag'&&x.entityId===501));
});
test('known managed fields on structural tags are allowed but do not grant property exceptions',async()=>{
 const s=sample();s.page[PROPS]=[20];assert.equal((await s.assess()).lecturerOnly,true);
 s.node['logseq.property/description']='';assert.equal((await s.assess()).lecturerOnly,false);
});
test('false, zero and empty unknown field values preserve native access',async()=>{
 for(const value of ['',null,0,false,[]]){const s=sample();s.node['user.property/field']=value;assert.equal((await s.assess()).lecturerOnly,false);}
});
test('a listed Task still exposes its native user-facing fields',async()=>{
 const s=sample();s.entities.set(93,{id:93,ident:'logseq.class/Task',[PROPS]:[501]});s.node['block/tags'].push(93);
 const r=await s.assess('logseq.class/Page,logseq.class/Root,logseq.class/Task');assert.equal(r.lecturerOnly,false);assert.ok(r.reasons.some(x=>x.ownerId===93&&x.entityId===501));
});
test('unresolved identities never receive exceptions',async()=>{
 const s=sample();s.entities.delete(91);assert.equal((await s.assess()).lecturerOnly,false);
});
test('identity-free or wrong-ID lookup cannot satisfy the policy',async()=>{
 const s=sample();s.gateway.pullMany=async()=>[{id:888,ident:'logseq.class/Page'}, {id:91,title:'Page'}];assert.equal((await s.assess()).lecturerOnly,false);
});
test('lookup failure retains native access and emits value-free reason',async()=>{
 const s=sample();s.gateway.pullMany=async()=>{throw new Error('PRIVATE GRAPH PATH');};const r=await s.assess();assert.equal(r.lecturerOnly,false);
 assert.ok(r.reasons.some(x=>x.code==='structural-lookup-failed'));assert.ok(!JSON.stringify(r).includes('PRIVATE GRAPH PATH'));
});
test('bounded lookup failure does not become an allowlisted result',async()=>{
 const r=await sample().assess(undefined,{limit:1});assert.equal(r.lecturerOnly,false);assert.ok(r.reasons.some(x=>x.code==='structural-lookup-limit'));
});
test('invalid SDK-side settings retain access instead of reverting silently to defaults',async()=>{
 const r=await sample().assess('logseq.class/*');assert.equal(r.lecturerOnly,false);assert.ok(r.reasons.some(x=>x.code==='structural-allowlist-invalid'));
});
test('malformed structural field/parent references are not an empty safe schema',async()=>{
 for(const key of [PROPS,PARENTS]){const s=sample();s.root[key]=['not-an-entity-id'];const r=await s.assess();assert.equal(r.lecturerOnly,false);assert.ok(r.reasons.some(x=>x.code==='structural-references-unknown'));}
});
test('shared structural snapshots avoid duplicate lookups within one refresh',async()=>{
 const s=sample(),resolver=new StructuralTagResolver(s.gateway,s.inv.tags);
 await resolver.resolveForNode(s.node);const n=s.calls.length;await resolver.resolveForNode(s.node);assert.equal(s.calls.length,n);
});
test('a new snapshot detects native schema customization after previous safe render',async()=>{
 const s=sample();assert.equal((await s.assess()).lecturerOnly,true);s.root[PROPS]=[666];assert.equal((await s.assess()).lecturerOnly,false);
});
test('cycles do not recurse indefinitely, foreign fields in a cycle remain blockers',async()=>{
 const s=sample();s.root[PARENTS]=[91];s.page[PARENTS]=[92];assert.equal((await s.assess()).lecturerOnly,true);
 s.page[PROPS]=[900];assert.equal((await s.assess()).lecturerOnly,false);
});
test('native expansion, native fields request and uncertain rows override safe structural scope',async()=>{
 const r=await sample().assess();for(const options of [{disclosure:true},{manual:true},{foreignRows:true},{enabled:false},{disclosure:null}])assert.equal(assessNativeControls({lecturerOnly:r.lecturerOnly,...options}).hide,false);
});
test('diagnostic distinguishes recognized structural tags from blockers without leaking values',async()=>{
 const s=sample(),scope=await s.assess();scope.structural.recognized=enrichIdentityReasons(scope.structural.recognized,s.entities);
 const text=formatNativeDiagnostics({capturedAt:'now',nodes:[{uuid:'test-uuid',scope,disclosure:'collapsed',manualNative:false,rows:[],reasons:[],controls:[]}]});
 assert.match(text,/Structural-tag allowlist: logseq.class\/Page, logseq.class\/Root/);
 assert.match(text,/Recognized structural tag: logseq.class\/Root \(parent of plugin.class.logseq-lecturer\/llNode\)/);
 assert.match(text,/Lecturer-only verified/);assert.ok(!text.includes('SECRET'));assert.ok(!text.includes('PRIVATE'));
});
test('custom-field reason identifies the structural owner and does not say it was ignored',async()=>{
 const s=sample();s.page[PROPS]=[500];s.entities.set(500,{id:500,ident:'user.property/Reviewer'});
 const scope=await s.assess();const reasons=enrichIdentityReasons(scope.reasons,s.entities);
 assert.match(reasonText(reasons[0]),/field on an allowlisted structural tag: user.property\/Reviewer \(owner logseq.class\/Page\)/);
});
