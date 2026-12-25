// The styles read only the fields they decode (change speed-up-the-plugin, todo.md P7).
import test from 'node:test';
import assert from 'node:assert/strict';
import definition from '../config/schema.js';
import styles from '../config/styles.js';
import {resolveSchema} from '../src/model.js';
import {StyleController,styleProperties} from '../src/style-engine.js';
import {LogseqGateway} from '../src/api.js';
const schema=await resolveSchema(definition);
const ident=key=>'plugin.property.logseq-lecturer/logseq_lecturer_'+key;

test('the style refresh asks for the uuid, the tags and the Lecturer fields only',async()=>{
  const requests=[];
  const inv={tags:new Map([['slide',{'db/id':10}]]),choices:new Map(),
    properties:new Map(schema.properties.map((p,i)=>[p.key,{'db/id':100+i,'db/ident':ident(p.key)}]))};
  const gateway={graphToken:async()=>'a',parentEdges:async()=>[],pullMany:async()=>[],
    taggedNodes:async(ids,options)=>{requests.push(options);return [{'block/uuid':'11111111-1111-5111-8111-111111111111','block/tags':[{'db/id':10}]}];}};
  const c=new StyleController({provideStyle:()=>{}},gateway,schema,styles,async()=>inv,()=>({enableStyles:true}),()=>{});
  try{await c.refresh();}finally{c.dispose();}
  assert.equal(requests.length,1);
  assert.deepEqual(requests[0]?.attributes,['block/uuid','block/tags',...schema.properties.filter(p=>[
    'visibility','presentation_visibility','document_visibility','view','tone','slide_type','slide_layout'
  ].includes(p.key)).map(p=>ident(p.key))]);
});

test('the gateway pulls exactly the requested attributes and refuses unsafe ones',async()=>{
  const calls=[],g=new LogseqGateway({DB:{datascriptQuery:async(...a)=>{calls.push(a);return [[{'block/uuid':'u'}]];}}});
  assert.deepEqual(await g.taggedNodes([1,2],{attributes:['block/uuid','block/tags',ident('slide_type')]}),[{'block/uuid':'u'}]);
  assert.equal(calls[0][0],`[:find (pull ?b [:db/id :block/uuid :block/tags :${ident('slide_type')}]) :in $ [?tag ...] :where [?b :block/tags ?tag]]`);
  assert.equal(calls[0][1],'[1 2]');
  await g.taggedNodes([1]);assert.match(calls[1][0],/pull \?b \[\*\]/);
  await assert.rejects(g.taggedNodes([1],{attributes:['block/uuid] x']}),/Unsafe/);
});

test('nested custom style variants keep all their property dependencies',()=>{
  const when={any:[{property:'first'},{all:[{property:'second'}]}]};
  const properties=['first','unused','second'].map(key=>({key}));
  const fields=styleProperties({properties},{tags:{slide:{variants:[{when}]}}});
  assert.deepEqual(fields.map(p=>p.key),['first','second']);
});
