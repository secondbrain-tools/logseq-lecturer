import {execFileSync} from 'node:child_process';
import {test,expect,chromium} from '@playwright/test';
import {root,writeJson} from '../runtime.mjs';
import path from 'node:path';
import {serveDirectory} from '../serve-directory.mjs';
test('Suite Default loads its table styles and bundled presentation fonts',async()=>{
 const output=path.join(root,'output/migration-proofs/current-templates');
 execFileSync(path.join(root,'.venv/bin/python'),['scripts/verification/proof_templates.py',
  '--template','suite-default','--output',output,'--evidence-dir',path.join(output,'evidence')],{cwd:root});
 const directory=path.join(output,'suite-default-presentation');
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 const server=await serveDirectory(directory);
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}}),loaded=[],failed=[],errors=[];
  page.on('response',response=>{
   if(response.ok())loaded.push(response.url());
   else if(!response.url().endsWith('/favicon.ico'))failed.push(response.url());
  });
  page.on('requestfailed',r=>failed.push(r.url()));page.on('pageerror',e=>errors.push(e.message));
  await page.goto(server.url+'/index.html',{waitUntil:'networkidle'});await page.evaluate(()=>document.fonts.ready);
  await expect(page.locator('.pub-slide')).toHaveCount(11);await expect(page.locator('table.pub-table')).toHaveCount(9);
  const data=await page.evaluate(()=>({views:[...document.querySelectorAll('table.pub-table')].map(t=>t.dataset.view),text:document.body.textContent,fonts:[...document.fonts].map(f=>({family:f.family,status:f.status})),cells:[...document.querySelector('.pub-slide .pub-content>.pub-children').children].map(c=>c.getBoundingClientRect().width),ids:[...document.querySelectorAll('[id]')].map(e=>e.id)}));
  expect(data.views).toEqual(['plain','band','panel','lane','card','showcase','step','tag','outline']);
  expect(data.text).toContain('NATIVE_CODE');expect(data.text).toContain('NATIVE-CARD');expect(data.cells[1]/data.cells[0]).toBeCloseTo(2,1);
  expect(new Set(data.ids).size).toBe(data.ids.length);expect(failed).toEqual([]);expect(errors).toEqual([]);
  // ship-fonts-with-themes: the generated @font-face rules name the declared .ttf files of the same family.
  expect(loaded.some(url=>/source-sans-pro-regular\.(woff|ttf)$/.test(url))).toBe(true);
  for(const view of data.views.filter(v=>v!=='plain'))expect(loaded.some(url=>url.endsWith('topic-'+view+'-table.css'))).toBe(true);
  await page.locator('.pub-slide').first().screenshot({path:path.join(output,'reference-html.png')});
  await page.locator('.pub-slide').filter({has:page.locator('table[data-view=showcase]')}).screenshot({path:path.join(output,'reference-table.png')});
  await writeJson(path.join(output,'browser.json'),{status:'passed',browserVersion:browser.version(),loadedResources:loaded,data,checks:{capturedNativeHtmlShell:true,nineTablesAndEightCssImports:true,bundledFontsLoaded:true,independentOneTwoTracks:true,uniqueAnchors:true,noMissingResources:true}});
 }finally{await server.close();await browser.close();}
});
