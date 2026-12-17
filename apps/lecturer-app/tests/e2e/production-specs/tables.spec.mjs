import {test,expect,chromium} from '@playwright/test';
import {withHost,root,writeJson} from '../runtime.mjs';
import {initializeGraph,call} from '../host.mjs';
import {readSchema,ensureTags,ensureProperty,fixtureUuid,nativeValue} from '../native-schema.mjs';
import {uuidOf} from '../seed.mjs';
import {startNativeHttp} from '../probe.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {spawn} from 'node:child_process';
import {proofLogPath} from '../proof-logs.mjs';
test('M7 native tables: nine Views, two orientations, images, merges and target policy',async()=>{
 test.setTimeout(600_000);
 await withHost(async context=>{
  const ready=await initializeGraph(context),frame=ready.frame,schema=await readSchema(),tags=await ensureTags(frame,schema),fields={},roles={},tokens=[];
  for(const key of ['view','table_orientation','table_merge_rows','table_merge_columns','table_image_position','table_image_column_width','table_outputs','visibility','expand_height','page_break','figure_caption'])fields[key]=await ensureProperty(frame,schema.properties.find(p=>p.key===key));
  let publication=await call(frame,'Editor','getPage','M7 Native Table Acceptance');
  if(!publication)publication=await call(frame,'Editor','createPage','M7 Native Table Acceptance',{}, {createFirstBlock:false,redirect:false});
  roles.publication=uuidOf(publication);await call(frame,'Editor','addBlockTag',roles.publication,uuidOf(tags.publication));
  async function block(role,parent,text,kind='block',values={}){
   const uuid=await fixtureUuid('m7.'+role);roles[role]=uuid;
   if(!await call(frame,'Editor','getBlock',uuid))await call(frame,'Editor','insertBlock',roles[parent],text,{sibling:false,end:true,customUUID:uuid});else await call(frame,'Editor','updateBlock',uuid,text);
   if(kind!=='block')await call(frame,'Editor','addBlockTag',uuid,uuidOf(tags[kind]));
   for(const [key,value]of Object.entries(values))await nativeValue(frame,uuid,fields[key],value);
  }
  const bytes=await fs.readFile(path.join(root,'output/playwright/native/fixtures/sample.png'));
  const address=await frame.evaluate(async bytes=>window.logseq.Assets.makeSandboxStorage().setItem('m7-native.png',{type:'Buffer',data:bytes}),[...bytes]);
  const image='![Native table image](../'+path.relative(ready.graph.path,address).split(path.sep).join('/')+')';
  await block('destination','publication','Native table reference destination','slide');
  async function table(key,view,orientation,extra={},position='none'){
   await block('slide.'+key,'publication',key,'slide',{expand_height:true,page_break:true});
   await block(key,'slide.'+key,'TABLE '+key,'table',{view:'table-'+view,table_orientation:orientation,table_image_position:position,...extra});
   for(let r=0;r<3;r++){
    await block(key+'.row.'+r,key,'LABEL '+key+' '+r,'group');
    for(let c=0;c<2;c++){
     const token='CELL-'+key.replaceAll('.','_')+'-'+r+'-'+c+'-END';tokens.push(token);await block(key+'.cell.'+r+'.'+c,key+'.row.'+r,token);
    }
    await block(key+'.ref.'+r,key+'.row.'+r,'Table reference [['+roles.destination+']]');
    if(position!=='none')await block(key+'.image.'+r,key+'.row.'+r,image,'block',{figure_caption:'CAPTION '+key+' '+r});
   }
   await block(key+'.hidden',key,'NATIVE-HIDDEN-CELL','group',{visibility:'hidden'});
  }
  for(const orientation of ['columns','rows'])for(const view of ['plain','band','panel','lane','card','showcase','step','tag','outline'])await table(view+'.'+orientation,view,orientation);
  for(const [mr,mc] of [[false,false],[true,false],[false,true],[true,true]])await table('merge.'+Number(mr)+Number(mc),'showcase','columns',{table_merge_rows:mr,table_merge_columns:mc});
  for(const position of ['before-title','after-title','bottom','right'])await table('image.'+position,'showcase',position==='right'?'rows':'columns',position==='right'?{table_merge_rows:true,table_merge_columns:true,table_image_column_width:'24mm'}:{},position);
  await table('document-only','band','columns',{table_outputs:'document'});
  expect((await startNativeHttp(context)).connected).toBe(true);
  const result=await new Promise((resolve,reject)=>{
   const child=spawn(path.join(root,'.venv/bin/python'),[path.join(root,'scripts/verification/production_tables_probe.py')],{cwd:root,stdio:['pipe','pipe','pipe']});let output='',error='';
   const timeout=setTimeout(()=>{child.kill('SIGTERM');const force=setTimeout(()=>child.kill('SIGKILL'),3000);child.once('close',()=>clearTimeout(force));reject(Error('Native table probe timed out'));},240_000);
   child.stdout.on('data',v=>output+=v);child.stderr.on('data',v=>error+=v);child.on('error',reject);child.on('close',code=>{clearTimeout(timeout);if(code!==0)reject(Error(error));else{try{resolve(JSON.parse(output));}catch(e){reject(e);}}});
   child.stdin.end(JSON.stringify({api:context.config.api,graphUuid:ready.nativeGraphUuid,publicationUuid:roles.publication,roles,tokens,inputFingerprint:context.config.inputFingerprint}));
  });expect(result.status).toBe('passed');
 },{name:'production-tables',server:true});
 const out=path.join(root,'output/migration-proofs/m704'),fixture=JSON.parse(await fs.readFile(path.join(out,'fixture.json'),'utf8'));
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}});await page.goto(pathToFileURL(path.join(out,'index.html')).href,{waitUntil:'networkidle'});
  await page.locator('img').evaluateAll(images=>Promise.all(images.map(i=>i.decode())));
  expect(await page.locator('.pub-image figcaption').count()).toBe(12);
  for(const size of await page.locator('table.pub-table img').evaluateAll(es=>es.map(i=>i.getBoundingClientRect().width)))expect(size).toBeGreaterThan(10);
  const data=await page.evaluate(()=>({text:document.body.textContent,ids:[...document.querySelectorAll('[id]')].map(e=>e.id),tables:[...document.querySelectorAll('table.pub-table')].map(t=>({view:t.dataset.view,orientation:t.dataset.orientation,text:t.textContent,images:t.querySelectorAll('img').length}))}));
  for(const token of fixture.tokens)expect(data.text.split(token).length-1).toBe(1);
  expect(data.text).not.toContain('NATIVE-HIDDEN-CELL');expect(new Set(data.ids).size).toBe(data.ids.length);expect(data.tables).toHaveLength(26);
  for(const orientation of ['columns','rows'])for(const view of ['plain','band','panel','lane','card','showcase','step','tag','outline'])expect(data.tables.some(t=>t.view===view&&t.orientation===orientation)).toBe(true);
  expect(fixture.targets.presentation.tables[fixture.roles['document-only']].converted).toBe(false);expect(fixture.targets.document.tables[fixture.roles['document-only']].converted).toBe(true);
  for(const key of ['band.rows','showcase.rows','image.right','document-only'])await page.locator('#'+fixture.targets.presentation.anchors[fixture.roles[key]]).screenshot({path:path.join(out,key+'.png')});
  await writeJson(proofLogPath(root,'M7-04/browser.json'),{status:'passed',browserVersion:browser.version(),data,fixture});
 }finally{await browser.close();}
});
