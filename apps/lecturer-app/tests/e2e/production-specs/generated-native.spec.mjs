import {seedGenerated} from '../generated-native-seed.mjs';
import {test,expect,chromium} from '@playwright/test';
import {withHost,root,writeJson} from '../runtime.mjs';
import {initializeGraph,call} from '../host.mjs';
import {readSchema,ensureTags,ensureProperty,fixtureUuid,nativeValue} from '../native-schema.mjs';
import {uuidOf,idOf} from '../seed.mjs';
import {startNativeHttp} from '../probe.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {proofLogPath} from '../proof-logs.mjs';
const exec=promisify(execFile);

test('M9 native text, table, caption and note citations with scoped generated contents',async()=>{
 test.setTimeout(600_000);
 await withHost(async context=>{
  const {ready,roles,set}=await seedGenerated(context);
  expect((await startNativeHttp(context)).connected).toBe(true);
  const config={api:context.config.api,graphUuid:ready.nativeGraphUuid,publicationUuid:roles.publication,roles,inputFingerprint:context.config.inputFingerprint,sources:['article','book','chapterSource','proceedings','webpage','misc','secondBook'].map(k=>roles[k]),tokens:['M9-TEXT-TOKEN','M9-TABLE-TOKEN','M9-NOTE-TOKEN','M9-LABEL-TOKEN','M9-CAPTION-TOKEN','M9_CODE_TOKEN','M9-CODE-CAPTION','M9-REPEAT-TOKEN','M9-REFERENCE-TOKEN']};
  const probe=async extra=>{const child=exec(path.join(root,'.venv/bin/python'),[path.join(root,'scripts/verification/production_generated_probe.py')],{cwd:root,maxBuffer:8*1024*1024,timeout:240_000});child.child.stdin.end(JSON.stringify({...config,...extra}));return JSON.parse((await child).stdout);};
  const result=await probe();expect(result.status).toBe('passed');
  const publicRoot=path.join(root,'output/migration-proofs/m906/presentation');
  const server=http.createServer(async(req,res)=>{try{const relative=decodeURIComponent((req.url||'/').split('?')[0]).replace(/^\//,'')||'index.html';const file=path.resolve(publicRoot,relative);if(!file.startsWith(publicRoot+path.sep))throw Error('outside');const data=await fs.readFile(file);res.setHeader('Content-Type',file.endsWith('.html')?'text/html':file.endsWith('.css')?'text/css':file.endsWith('.js')?'text/javascript':'application/octet-stream');res.end(data);}catch{res.statusCode=404;res.end();}});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
  try{
   const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'networkidle'});await page.waitForFunction(()=>window.LecturerDeck?.isReady());
   const ids=await page.locator('[id]').evaluateAll(es=>es.map(e=>e.id));expect(new Set(ids).size).toBe(ids.length);
   const broken=await page.locator('a[href^="#"]').evaluateAll(es=>es.filter(e=>!document.getElementById(e.hash.slice(1))).map(e=>e.hash));expect(broken).toEqual([]);
   expect(await page.locator('.pub-generated-contents').count()).toBe(1);
   expect(await page.locator('a.pub-citation').count()).toBe(8);
   expect(await page.locator('#'+result.targets.presentation.anchors[roles.figureRef]).textContent()).toContain('Diagram M9');
   expect(await page.locator('body').textContent()).not.toContain('PRIVATE EXCLUDED SOURCE');
   await page.screenshot({path:path.join(root,'output/migration-proofs/m906/native-contents.png')});
   await page.evaluate(()=>LecturerDeck.slide(2));await page.screenshot({path:path.join(root,'output/migration-proofs/m906/native-caption.png')});
   await page.evaluate(()=>LecturerDeck.slide(document.querySelectorAll('.reveal .slides>section').length-1));await page.screenshot({path:path.join(root,'output/migration-proofs/m906/native-union.png')});
   expect(errors).toEqual([]);
   await set('codeFigure','figure_label','m9-figure');const duplicate=await probe({expectError:'FIGURE_LABEL_DUPLICATE'});expect(duplicate.nodeUuid).toBe(roles.codeFigure);await set('codeFigure','figure_label','m9-code');
   await set('secondBook','source_citation_key','m9_book');const collision=await probe({expectError:'SOURCE_KEY_COLLISION'});expect(collision.nodeUuid).toBe(roles.secondBook);await set('secondBook','source_citation_key','m9_second_book');
   await fs.copyFile(proofLogPath(root,'M9-06/host.json'),proofLogPath(root,'M9-06/initial-host.json'));
   await fs.copyFile(path.join(root,'output/migration-proofs/m906/document/main.pdf'),path.join(root,'output/migration-proofs/m906/initial-main.pdf'));
   await set('text','view','card');await set('slide1','layout_common','stack');
   const changed=await probe();
   for(const target of ['presentation','document']){
    expect(changed.targets[target].markers).toEqual(result.targets[target].markers);
    expect(changed.targets[target].generated.figures).toEqual(result.targets[target].generated.figures);
    expect(changed.targets[target].generated.contents).toEqual(result.targets[target].generated.contents);
   }
   await page.reload({waitUntil:'networkidle'});await page.waitForFunction(()=>window.LecturerDeck?.isReady());
   expect(await page.locator('a.pub-citation').count()).toBe(8);
   await writeJson(proofLogPath(root,'M9-06/browser.json'),{status:'passed',host:ready.host,browserVersion:browser.version(),ids,errors,duplicate,collision,checks:{allLinksResolve:true,uniqueAnchors:true,captionCitationsRendered:true,ordinaryLabelDoesNotProjectBody:true,automaticOverviewNotCrossTargetSuppressed:true,duplicateFigureLabelNodeDiagnostic:true,duplicateNativeSourceKeyDiagnostic:true,viewLayoutChangesPreserveMarkersFiguresAndContents:true}});
  }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
 },{name:'production-generated',server:true});
});
