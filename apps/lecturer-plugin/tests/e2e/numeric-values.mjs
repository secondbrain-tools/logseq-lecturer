/** Real DB regression: run after npm run build with the native host cache configured. */
import assert from 'node:assert/strict';
import {withHost,writeJson,outputRoot} from './runtime.mjs';
import {initializeGraph,readyHost,call} from './host.mjs';
import {LogseqGateway,GraphSession} from '../../src/api.js';
import {outlineModel,saveOutlineField} from '../../src/outline-fields.js';
import definition from '../../config/schema.js';
import {resolveSchema,entityUuid,entityId,entityIdent,attr} from '../../src/model.js';
await withHost(async context=>{
 let {frame}=await initializeGraph(context);
 const schema=await resolveSchema(definition),spec=schema.properties.find(p=>p.key==='reveal_step'),tag=schema.tags.find(t=>t.key==='block');
 if(!await call(frame,'Editor','getTag',tag.uuid))await call(frame,'Editor','createTag','ll.'+tag.name,{uuid:tag.uuid});
 await call(frame,'Editor','upsertProperty',spec.apiKey,{type:'number',cardinality:'one',hide:false},{name:spec.apiKey});
 const sdk={App:{},DB:{},Editor:{}};
 for(const [scope,methods] of Object.entries({App:['getCurrentGraph'],DB:['datascriptQuery'],Editor:['upsertBlockProperty','removeBlockProperty']}))for(const method of methods)sdk[scope][method]=(...args)=>call(frame,scope,method,...args);
 const g=new LogseqGateway(sdk),graph=await g.graphToken(),session=new GraphSession(g,graph,0,()=>0);
 const installer={exclusive:fn=>fn(),session:async()=>session};
 const p={...await call(frame,'Editor','getProperty',spec.apiKey),apiKey:spec.apiKey},nativeTag=await call(frame,'Editor','getTag',tag.uuid);
 const inv={properties:new Map([[spec.key,p]]),tags:new Map([[tag.key,nativeTag]]),choices:new Map()};
 const page=await call(frame,'Editor','createPage','Numeric regression '+Date.now(),{}, {createFirstBlock:false,redirect:false});
 const node=await call(frame,'Editor','insertBlock',entityUuid(page),'Numeric value-node regression',{sibling:false,end:true}),uuid=entityUuid(node);
 await call(frame,'Editor','addBlockTag',uuid,tag.uuid);
 const read=async()=>outlineModel(await g.block(uuid),schema,inv,g,await g.parentEdges());
 const results=[];
 for(const input of ['0','2','0','']){
  await saveOutlineField({gateway:g,installer,schema,inv,model:await read(),graph,key:spec.key,input});
  const expected=input===''?undefined:Number(input),before=await read();
  assert.equal(before.values.reveal_step,expected);
  const raw=attr(before.node,entityIdent(p));
  if(input!=='')assert.ok(entityId(raw)>0,'Native host stores a value-node reference');
  await context.page.reload({waitUntil:'domcontentloaded'});({frame}=await readyHost(context));
  assert.equal((await read()).values.reveal_step,expected);
  results.push({input,raw,decoded:expected??null});
 }
 console.log('Native numeric save/read/reload:',JSON.stringify(results));
 await writeJson(outputRoot+'/numeric-values-result.json',results);
},{name:'numeric-values'});
