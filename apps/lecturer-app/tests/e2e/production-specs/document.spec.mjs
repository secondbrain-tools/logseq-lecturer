import {test,expect} from '@playwright/test';
import {withHost,root,writeJson} from '../runtime.mjs';
import {initializeGraph,call} from '../host.mjs';
import {readSchema,ensureTags,ensureProperty,fixtureUuid,nativeValue} from '../native-schema.mjs';
import {uuidOf} from '../seed.mjs';
import {startNativeHttp} from '../probe.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {proofLogPath} from '../proof-logs.mjs';
test('M6 native document: independent multi-page cells, captions, code, links and reading order',async()=>{
 test.setTimeout(600_000);
 await withHost(async context=>{
  const ready=await initializeGraph(context),frame=ready.frame,schema=await readSchema(),tags=await ensureTags(frame,schema),fields={},roles={};
  for(const key of ['document_layout','document_column_tracks','document_layout_gap','document_layout_gap_custom','view','tone','figure_caption','document_language'])fields[key]=await ensureProperty(frame,schema.properties.find(p=>p.key===key));
  let publication=await call(frame,'Editor','getPage','M6 Native Document Acceptance');
  if(!publication)publication=await call(frame,'Editor','createPage','M6 Native Document Acceptance',{}, {createFirstBlock:false,redirect:false});
  roles.publication=uuidOf(publication);await call(frame,'Editor','addBlockTag',roles.publication,uuidOf(tags.publication));
  await nativeValue(frame,roles.publication,fields.document_language,'de');
  async function block(role,parent,text,kind='block',values={}){
   const uuid=await fixtureUuid('m6.'+role);roles[role]=uuid;
   if(!await call(frame,'Editor','getBlock',uuid))await call(frame,'Editor','insertBlock',roles[parent],text,{sibling:false,end:true,customUUID:uuid});else await call(frame,'Editor','updateBlock',uuid,text);
   if(kind!=='block')await call(frame,'Editor','addBlockTag',uuid,uuidOf(tags[kind]));
   for(const [key,value]of Object.entries(values))await nativeValue(frame,uuid,fields[key],value);
  }
  await block('columns','publication','Native independent cells','group',{document_layout:'columns',document_column_tracks:'1fr 2fr'});
  await block('left','columns','Left native owner','group',{view:'card',tone:'info'});
  await block('right','columns','Right native owner','group',{view:'plain',tone:'neutral'});
  for(let i=1;i<=65;i++)await block('left.'+i,'left','LEFT-'+String(i).padStart(3,'0')+' '+('Left native cell keeps its own ordered text. '.repeat(4)));
  for(let i=1;i<=90;i++)await block('right.'+i,'right','RIGHT-'+String(i).padStart(3,'0')+' '+('Right native cell contains different complete content. '.repeat(4)));
  const bytes=await fs.readFile(path.join(root,'output/playwright/native/fixtures/sample.png'));
  const address=await frame.evaluate(async bytes=>window.logseq.Assets.makeSandboxStorage().setItem('m6-native.png',{type:'Buffer',data:bytes}),[...bytes]);
  await block('figure','left','![Native figure](../'+path.relative(ready.graph.path,address).split(path.sep).join('/')+')','block',{figure_caption:'LEFT-CAPTION Native figure caption'});
  await block('code','right','```python\nNATIVE-CODE = "Complete source bytes"\nprint(NATIVE-CODE)\n```');
  await block('link','left','Native link [['+roles['left.1']+']]');
  await block('fallback','publication','Nested fallback owner','group',{document_layout:'columns',document_column_tracks:'1fr 2fr'});
  await block('nested','fallback','Nested unqualified grid','group',{document_layout:'columns'});await block('nestedA','nested','NESTED-A preserved');await block('nestedB','nested','NESTED-B preserved');await block('fallbackRight','fallback','FALLBACK-RIGHT preserved');
  await block('rows','publication','Natural rows','group',{document_layout:'rows',document_layout_gap:'custom',document_layout_gap_custom:'4vw'});await block('rowA','rows','NATURAL-ROW-A');await block('rowB','rows','NATURAL-ROW-B');
  expect((await startNativeHttp(context)).connected).toBe(true);
  const result=await new Promise((resolve,reject)=>{
   const child=spawn(path.join(root,'.venv/bin/python'),[path.join(root,'scripts/verification/production_document_probe.py')],{cwd:root,stdio:['pipe','pipe','pipe']});let output='',error='';
   const timeout=setTimeout(()=>{child.kill('SIGTERM');const force=setTimeout(()=>child.kill('SIGKILL'),3000);child.once('close',()=>clearTimeout(force));reject(Error('Native document probe timed out'));},240_000);
   child.stdout.on('data',v=>output+=v);child.stderr.on('data',v=>error+=v);child.on('error',reject);child.on('close',code=>{clearTimeout(timeout);if(code!==0)reject(Error(error));else{try{resolve(JSON.parse(output));}catch(e){reject(e);}}});
   child.stdin.end(JSON.stringify({api:context.config.api,graphUuid:ready.nativeGraphUuid,publicationUuid:roles.publication,roles,inputFingerprint:context.config.inputFingerprint}));
  });
  expect(result.status).toBe('passed');expect(result.widths.ratio).toBeCloseTo(2,2);
  expect(result.diagnostics.some(d=>d.code==='DOCUMENT_LAYOUT_LINEARIZED'&&d.nodeUuid===roles.nested)).toBe(true);
  expect(result.diagnostics.some(d=>d.code==='DOCUMENT_ROWS_NATURAL_FLOW')).toBe(true);
  await writeJson(proofLogPath(root,'M6-03/host-pdf.json'),{...result,roles,host:ready.host});
 },{name:'production-document',server:true});
});
