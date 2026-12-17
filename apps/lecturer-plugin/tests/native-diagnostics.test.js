import test from 'node:test';
import assert from 'node:assert/strict';
import {attr,entityId,entityIdent,referenceIds} from '../src/model.js';
import {assessLecturerOnlyNode,lecturerOnlyNode,assessNativeControls,hideNativeControls} from '../src/native-properties.js';
import {diagnosticLabels,enrichIdentityReasons,reasonText,formatNativeDiagnostics} from '../src/native-diagnostics.js';
function fixture(){
  const field={id:20,ident:'plugin.property.logseq-lecturer/author',title:'Author'};
  const tag={id:10,ident:'plugin.class.logseq-lecturer/Lecture','logseq.property.class/properties':[20]};
  return {node:{'block/uuid':'10000000-0000-4000-8000-000000000001','block/tags':[10],'block/title':'PRIVATE PAGE',
    [field.ident]:'SECRET AUTHOR'},inv:{tags:new Map([['publication',tag]]),properties:new Map([['author',field]])},tag,field};
}
// Frozen 0.7.1 decision, independent from the newly factored explanation.
function baseline(node,inv){
 if(!node||!inv?.tags?.size||!inv?.properties||attr(node,'block/link'))return false;
 const tags=referenceIds(attr(node,'block/tags')),managedTags=new Map([...inv.tags.values()].map(t=>[entityId(t),t]));
 const properties=new Set([...inv.properties.values()].map(entityId)),idents=new Set([...inv.properties.values()].map(entityIdent));
 if(!tags.length||tags.some(id=>!managedTags.has(id)))return false;
 const seen=new Set();const safe=id=>{if(seen.has(id))return true;seen.add(id);const t=managedTags.get(id);if(!t)return false;
  return referenceIds(attr(t,'logseq.property.class/properties')).every(id=>properties.has(id))&&referenceIds(attr(t,'logseq.property.class/extends')).every(safe);};
 if(!tags.every(safe))return false;
 for(const rawKey of Object.keys(node)){const k=rawKey.replace(/^:/,'');if(idents.has(k))continue;if(k.includes('/')&&!k.startsWith('block/')&&!k.startsWith('db/'))return false;}
 return true;
}
test('diagnostic assessment preserves all combinations of the existing ownership policy',()=>{
 for(let mask=0;mask<256;mask++){
  const {node,inv,tag}=fixture();
  if(mask&1)node['block/tags'].push(91);
  if(mask&2)node['logseq.property/created-by-ref']={id:1234};
  if(mask&4)node['user.property/private']=false;
  if(mask&8)tag['logseq.property.class/properties'].push(22);
  if(mask&16)tag['logseq.property.class/extends']=[14];
  if(mask&32)node['block/link']={id:300};
  if(mask&64)node['block/tags']=[];
  if(mask&128)inv.tags.clear();
  assert.equal(lecturerOnlyNode(node,inv),baseline(node,inv),`mask ${mask}`);
 }
});
test('diagnostic gate matches unchanged hiding predicate for every state combination',()=>{
 for(const disclosure of [undefined,null,false,true])for(let mask=0;mask<32;mask++){
  const a={disclosure,enabled:Boolean(mask&1),lecturerOnly:Boolean(mask&2),manual:Boolean(mask&4),requested:Boolean(mask&8),foreignRows:Boolean(mask&16)};
  assert.equal(assessNativeControls(a).hide,hideNativeControls(a));
 }
});
test('all blockers are explained, not only the first failed test',()=>{
 const{node,inv,tag}=fixture();node['block/tags'].push(90);node['logseq.property/created-by-ref']=123;tag['logseq.property.class/properties'].push(80);
 const result=assessLecturerOnlyNode(node,inv);assert.equal(result.lecturerOnly,false);
 assert.deepEqual(result.reasons.map(r=>r.code),['unmanaged-tag','unmanaged-tag-property','unclassified-attribute']);
 assert.ok(!JSON.stringify(result).includes('SECRET AUTHOR'));assert.ok(!JSON.stringify(result).includes('PRIVATE PAGE'));
});
test('native structural attributes remain ignored exactly as before',()=>{
 const{node,inv}=fixture();node['block/created-at']=1;node['block/updated-at']=2;node['db/id']=900;
 assert.deepEqual(assessLecturerOnlyNode(node,inv),{lecturerOnly:true,reasons:[]});
});
test('unclassified built-in tag is named without reclassifying it as safe',()=>{
 const{node,inv}=fixture();node['block/tags'].push(91);
 const scope=assessLecturerOnlyNode(node,inv);
 scope.reasons=enrichIdentityReasons(scope.reasons,new Map([[91,{id:91,ident:'logseq.class/Page',title:'PRIVATE TITLE'}]]));
 assert.equal(scope.lecturerOnly,false);assert.equal(reasonText(scope.reasons[0]),'Unclassified built-in tag: logseq.class/Page.');
 assert.ok(!JSON.stringify(scope).includes('PRIVATE TITLE'));
});
test('built-in property ident is reported but its value is omitted',()=>{
 const{node,inv}=fixture();node['logseq.property/created-by-ref']='SECRET USER';
 const scope=assessLecturerOnlyNode(node,inv);
 assert.match(reasonText(scope.reasons[0]),/Unclassified built-in attribute/);assert.ok(!JSON.stringify(scope).includes('SECRET USER'));
});
test('inherited unknown fields include their owning tag and keep blocking',()=>{
 const{node,inv,tag}=fixture();tag['logseq.property.class/extends']=[11];
 inv.tags.set('parent',{id:11,'logseq.property.class/properties':[92],'logseq.property.class/extends':[10]});
 const scope=assessLecturerOnlyNode(node,inv);assert.equal(scope.lecturerOnly,false);
 assert.equal(scope.reasons[0].ownerId,11);assert.equal(scope.reasons[0].entityId,92);
});
test('unresolved references use a numeric identity instead of user content',()=>{
 const reasons=enrichIdentityReasons([{code:'unmanaged-tag',entityId:777}],new Map());
 assert.match(reasonText(reasons[0]),/entity #777 \(identifier unavailable\)/);
});
test('manual reveal and native expansion both remain valid reasons',()=>{
 const r=assessNativeControls({lecturerOnly:true,manual:true,disclosure:true});
 assert.equal(r.hide,false);assert.deepEqual(r.reasons.map(x=>x.code),['native-fields-requested','native-expanded']);
});
test('label lookup rejects ambiguous display names without exposing them',()=>{
 const{inv,field}=fixture();assert.equal(diagnosticLabels(inv,[field]).get('Author'),'author');
 assert.equal(diagnosticLabels(inv,[field,{id:99,title:'Author'}]).has('Author'),false);
});
test('missing DOM selectors are explicitly uncertain rather than reported absent',()=>{
 const report=formatNativeDiagnostics({capturedAt:'2026-10-31T15:00:00Z',nodes:[{uuid:'abc',scope:{lecturerOnly:true,reasons:[]},disclosure:'not-found',manualNative:false,rows:[],controls:[],reasons:[],notObserved:true}]});
 assert.match(report,/may be absent or use different markup/);assert.match(report,/title-hover action is outside this inspection/);
});
test('report identifies a pending rendered-state mismatch without changing it',()=>{
 const report=formatNativeDiagnostics({capturedAt:'now',nodes:[{uuid:'abc',scope:{lecturerOnly:true,reasons:[]},disclosure:'collapsed',rows:[],reasons:[],controls:[{kind:'add-property',lecturerSuppressed:false,eligibleForSuppression:true,reasons:[]}]}]});
 assert.match(report,/refresh may be pending/);assert.match(report,/No repair was attempted/);
});
test('report escapes newline/bidi tricks in identifiers',()=>{
 const result=reasonText({code:'unmanaged-tag',entityId:9,ident:'user.class/Test\nFAKE\u202eheading'});
 assert.ok(!result.includes('\n'));assert.ok(!result.includes('\u202e'));assert.match(result,/Test FAKE heading/);
});
test('no mounted surface is not mistaken for a clean graph',()=>{
 const report=formatNativeDiagnostics({capturedAt:'now',nodes:[],notes:['Inline Lecturer controls are disabled.']});
 assert.match(report,/No conclusion about native controls on other pages/);assert.match(report,/disabled/);
});
test('read-only assessment leaves both node and inventory unchanged',()=>{
 const x=fixture();x.node['block/tags'].push(99);const before=structuredClone(x);
 assessLecturerOnlyNode(x.node,x.inv);assert.deepEqual(x,before);
});
test('standalone native report includes loaded plugin/build identity',()=>{
 const report=formatNativeDiagnostics({capturedAt:'now',build:{version:'0.7.2',fingerprint:'abc123',entry:'dist/index.js'},nodes:[]});
 assert.match(report,/Lecturer: 0.7.2 \/ build abc123 \/ dist\/index.js/);
});
