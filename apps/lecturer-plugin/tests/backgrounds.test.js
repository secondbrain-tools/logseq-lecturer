import test from 'node:test';
import assert from 'node:assert/strict';
import definition from '../config/schema.js';
import {resolveSchema,inheritedPropertyKeys,entityId,entityIdent,entityUuid} from '../src/model.js';
import {authoringContract,normalizeAuthoringValue} from '../src/authoring-contract.js';
import {fieldIsRelevant} from '../src/field-ui.js';
import {ribbonPosition} from '../src/ribbon-model.js';
import {SchemaInstaller} from '../src/installer.js';
import {MemoryGateway,MemoryStore} from './mock-gateway.js';
import {syncNativeType,nativeTypeKey} from '../src/native-type.js';

const roles=['slide-background','block-background'];
test('background roles are media Block types and never inherit structural Slide',async()=>{
 const schema=await resolveSchema(definition),contract=authoringContract(schema);
 for(const key of roles){
  const tag=schema.tags.find(t=>t.key===key);
  assert.deepEqual(tag.parents,['block']);assert.deepEqual(tag.contexts,['slide']);
  const fields=inheritedPropertyKeys(schema,[key]);
  for(const field of ['block_type','visibility','background_fit','background_position','background_media_opacity','background_video_loop','background_video_autoplay'])assert.ok(fields.includes(field),field);
  assert.ok(!fields.includes('slide_type'));
  assert.ok(schema.properties.find(p=>p.key==='block_type').choices.some(c=>c.key===key));
 }
 for(const key of ['background_fit','background_position','background_media_opacity','background_video_loop','background_video_autoplay']){
  const field=contract.fields.find(f=>f.key===key);
  assert.deepEqual(field.allowedTypes,roles);assert.deepEqual(field.semantics.targets,['presentation']);
  assert.equal(ribbonPosition(schema.properties.find(p=>p.key===key)),'tag');
 }
});
test('background controls retain zero/false and video controls follow detected video',async()=>{
 const schema=await resolveSchema(definition),contract=authoringContract(schema);
 const field=key=>contract.fields.find(f=>f.key===key);
 assert.deepEqual(normalizeAuthoringValue(field('background_media_opacity'),0),{state:'value',value:0});
 assert.throws(()=>normalizeAuthoringValue(field('background_media_opacity'),1.1));
 for(const key of ['background_video_loop','background_video_autoplay']){
  assert.equal(field(key).semantics.defaults.effective.value,true);
  assert.deepEqual(normalizeAuthoringValue(field(key),false),{state:'value',value:false});
  const spec=schema.properties.find(p=>p.key===key);
  assert.equal(fieldIsRelevant(spec,{$content:['image']}),false);
  assert.equal(fieldIsRelevant(spec,{$content:['video']}),true);
 }
 assert.equal(field('background_fit').semantics.defaults.effective.value,'cover');
 assert.equal(field('background_position').semantics.defaults.effective.value,'center');
});
test('new roles install and native type switching preserves the attachment and options',async()=>{
 const schema=await resolveSchema(definition),gateway=new MemoryGateway(),installer=new SchemaInstaller(gateway,schema,new MemoryStore());
 await installer.install('ll.');const inv=await installer.inventory(),session=await installer.session(),selector=schema.selectors[0];
 const media=gateway.insert({'block/title':'![Attached image](../assets/title.png)','block/tags':[entityId(inv.tags.get('block'))],
  [entityIdent(inv.properties.get('background_media_opacity'))]:0,[entityIdent(inv.properties.get('background_video_loop'))]:false});
 const native=inv.properties.get('block_type'),spec=schema.properties.find(p=>p.key==='block_type');
 for(const key of roles){
  await gateway.setValue(entityUuid(media),native,entityId(inv.choices.get(spec.choices.find(c=>c.key===key).uuid)),{entityId:true});
  await syncNativeType(gateway,session,entityUuid(media),schema,selector,inv,{direction:'request'});
  assert.equal(nativeTypeKey(media,schema,selector,inv),key);
  assert.equal(media['block/title'],'![Attached image](../assets/title.png)');
  assert.equal(media[entityIdent(inv.properties.get('background_media_opacity'))],0);
  assert.equal(media[entityIdent(inv.properties.get('background_video_loop'))],false);
 }
 const names=schema.properties.map(p=>p.label.toLowerCase());
 for(const key of ['background_fit','background_media_opacity'])assert.equal(names.filter(n=>n===schema.properties.find(p=>p.key===key).label.toLowerCase()).length,1);
});

import {withContentContext} from '../src/content-context.js';
test('native Asset blocks and native references reveal video options without Markdown paths',()=>{
 const own=withContentContext({}, {'block/title':'',':logseq.property.asset/type':'mp4'},['slide-background']);
 assert.deepEqual(own.$content,['video']);
 const referenced=withContentContext({}, {'block/title':'[[asset-uuid]]'},['block-background'],new Map([[42,{'logseq.property.asset/type':'webm'}]]));
 assert.deepEqual(referenced.$content,['video']);
 assert.deepEqual(withContentContext({}, {'block/title':'No media'},['block']).$content,[]);
});

test('background blocks focus on their role controls and preserve unrelated stored settings',async()=>{
 const schema=await resolveSchema(definition),values={$types:['block','slide-background'],$content:['image'],view:'card'};
 assert.equal(fieldIsRelevant(schema.properties.find(p=>p.key==='view'),values),false);
 assert.equal(fieldIsRelevant(schema.properties.find(p=>p.key==='background_fit'),values),true);
 assert.equal(fieldIsRelevant(schema.properties.find(p=>p.key==='visibility'),values),true);
 assert.equal(values.view,'card');
});
