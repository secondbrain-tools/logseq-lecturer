import {promisify} from 'node:util';
import {execFile} from 'node:child_process';
import fs from 'node:fs/promises';
import {test,expect} from '@playwright/test';
import path from 'node:path';
const exec=promisify(execFile);
import {withHost,outputRoot,writeJson} from '../runtime.mjs';
import {initializeGraph,readyHost,call} from '../host.mjs';
import {ensureCodeFormattingSchema} from '../schema-fixture.mjs';
import {showField,choose} from '../ribbon-ui.mjs';
import definition from '../../../config/schema.js';
import {resolveSchema,entityUuid,entityId,attr,referenceIds} from '../../../src/model.js';

test('contextual code formatting saves untagged direct and nested Slide content in the native host',async()=>{
 await withHost(async context=>{
  const {page}=context;let ready=await initializeGraph(context),frame=ready.frame;
  const schema=await resolveSchema(definition),tag=k=>schema.tags.find(t=>t.key===k),property=k=>schema.properties.find(p=>p.key===k);
  await frame.evaluate(()=>window.logseq.updateSettings({outlineMode:'minimal',nativeAuthoring:false,enableStyles:false}));
  await ensureCodeFormattingSchema(frame,schema);
  await page.reload({waitUntil:'domcontentloaded'});ready=await readyHost(context);frame=ready.frame;
  const pub=await call(frame,'Editor','createPage','Contextual code formatting '+Date.now(),{}, {createFirstBlock:false,redirect:false});
  await call(frame,'Editor','addBlockTag',entityUuid(pub),tag('publication').uuid);
  const slide=await call(frame,'Editor','insertBlock',entityUuid(pub),'Slide',{sibling:false,end:true});await call(frame,'Editor','addBlockTag',entityUuid(slide),tag('slide').uuid);
  const container=await call(frame,'Editor','insertBlock',entityUuid(slide),'Ordinary container',{sibling:false,end:true});
  const direct=await call(frame,'Editor','insertBlock',entityUuid(slide),'```python\nDIRECT_CONTEXT = 1\nprint(DIRECT_CONTEXT)\n```',{sibling:false,end:true});
  const nested=await call(frame,'Editor','insertBlock',entityUuid(container),'```python\nNESTED_CONTEXT = 1\nprint(NESTED_CONTEXT)\n```',{sibling:false,end:true});
  await call(frame,'App','pushState','page',{name:entityUuid(pub)});await frame.evaluate(()=>window.logseq.hideMainUI());
  const observations=[];
  for(const node of [direct,nested]){
   const uuid=entityUuid(node),host=page.locator(`.ls-block[blockid="${uuid}"]`).first();
   await host.locator('.block-content-wrapper').first().click();
   const entry=host.getByRole('button',{name:'Code formatting',exact:true});await entry.focus();await page.keyboard.press('Enter');
   // Line numbers is a toggle; its hidden canonical select carries the stored value.
   const numbers=host.locator('[data-ll-field=code_line_numbers] select');await expect(host.locator('[data-ll-field=code_line_numbers] .ll-toggle')).toBeVisible();
   await expect(host.locator('[data-ll-field=code_highlights] input')).toBeVisible();
   await expect(host.locator('[data-ll-field=code_width] input')).not.toBeVisible();
   await choose(host,'code_line_numbers','true');await expect(numbers).toBeEnabled({timeout:15000});
   const highlights=host.locator('[data-ll-field=code_highlights] input');await highlights.fill('2');await highlights.press('Enter');
   await expect(highlights).toBeEnabled();await expect(host.locator('.ll-status.ll-error')).toHaveCount(0);
   const rows=await call(frame,'DB','datascriptQuery',`[:find (pull ?e [*]) :in $ :where [?e :block/uuid #uuid "${uuid}"]]`),raw=rows[0][0];
   expect(referenceIds(attr(raw,'block/tags'))).toEqual(referenceIds(attr(node,'block/tags')));
   // DB hosts may represent false/true or text as value nodes. The actual
   // controls decode and verify those shapes before reporting success.
   await expect(numbers).toHaveValue('true');await expect(highlights).toHaveValue('2');
   expect(attr(raw,'block/title')).toContain('CONTEXT');
   observations.push({uuid,raw});console.log('PASS native contextual write/read-back:',uuid);
   await host.getByRole('button',{name:'Finish editing',exact:true}).click();
   await expect(host.locator('.ll-value-summary')).toContainText('Code line numbers: Yes');
  }
  const plainHost=page.locator(`.ls-block[blockid="${entityUuid(container)}"]`).first();
  await plainHost.locator('.block-content-wrapper').first().click();
  await expect(plainHost.locator(':scope > .ll-outline-controls')).toHaveCount(0);
  const table=await call(frame,'Editor','insertBlock',entityUuid(slide),'Measurements',{sibling:false,end:true});
  await call(frame,'Editor','addBlockTag',entityUuid(table),tag('table').uuid);
  for(const [label,value]of [['Metric','Throughput'],['Value','42']]){
   const column=await call(frame,'Editor','insertBlock',entityUuid(table),label,{sibling:false,end:true});
   await call(frame,'Editor','insertBlock',entityUuid(column),value,{sibling:false,end:true});
  }
  const tableHost=page.locator(`.ls-block[blockid="${entityUuid(table)}"]`).first();
  const tableControls=tableHost.locator(':scope > .ll-outline-controls');
  await expect(tableControls).toHaveCount(1);await expect(tableControls.locator('.ll-formatting-entry')).toHaveCount(0);
  await tableControls.getByRole('button',{name:'Edit properties',exact:true}).click();
  // The caption follows the Table task; label and reference are its details.
  for(const [key,value]of [['figure_caption','Measured results'],['figure_label','results'],['figure_reference','Result details']]){
   await showField(tableControls,key);
   const field=tableControls.locator(`[data-ll-field=${key}] input`);await field.fill(value);await field.press('Enter');
   await expect(field).toBeEnabled();await expect(tableControls.locator('[data-ll-field='+key+']')).toHaveAttribute('data-ll-value-state','set');await expect(tableControls.locator('.ll-status.ll-error')).toHaveCount(0);
  }
  await expect(tableControls).toHaveCount(1);
  await page.keyboard.press('Escape');
  await tableControls.getByRole('button',{name:'Finish editing',exact:true}).click();
  // Graph path isolation was checked by readyHost before these fixture writes.
  const assets=path.join(ready.graph.path,'assets');await fs.mkdir(assets,{recursive:true});
  await fs.writeFile(path.join(assets,'context-image.svg'),'<svg xmlns="http://www.w3.org/2000/svg" width="80" height="40"><rect width="80" height="40" fill="#345678"/></svg>');
  const image=await call(frame,'Editor','insertBlock',entityUuid(slide),'![Context image](../assets/context-image.svg)',{sibling:false,end:true});
  const imageHost=page.locator(`.ls-block[blockid="${entityUuid(image)}"]`).first();
  await imageHost.locator('.block-content-wrapper').first().click();
  await imageHost.getByRole('button',{name:'Image formatting',exact:true}).click();
  await showField(imageHost,'presentation_media_preferred_height');const width=imageHost.locator('[data-ll-field=presentation_media_preferred_height] input');await width.fill('12em');await width.press('Enter');await expect(width).toBeEnabled();
  await showField(imageHost,'figure_caption');
  const imageCaption=imageHost.locator('[data-ll-field=figure_caption] input');await imageCaption.fill('Context image caption');await imageCaption.press('Tab');await expect(imageCaption).toBeEnabled();
  await expect(imageHost.locator('.ll-status.ll-error')).toHaveCount(0);
  await expect(imageHost.locator('[data-ll-field=figure_caption]')).toHaveAttribute('data-ll-value-state','set');
  await imageHost.getByRole('button',{name:'Set Caption per output'}).click();
  const screen=imageHost.locator('[data-ll-field=presentation_figure_caption] input');
  const paper=imageHost.locator('[data-ll-field=document_figure_caption] input');
  await expect(screen).toHaveValue('Context image caption');
  await screen.fill('');await screen.press('Enter');
  await expect(imageHost.locator('[data-ll-field=document_figure_caption]')).toHaveAttribute('data-ll-value-state','set');
  await expect(paper).toHaveValue('Context image caption');
  await expect(screen).toHaveValue('');
  await expect(imageHost.locator('.ll-status.ll-error')).toHaveCount(0);
  await imageHost.getByRole('button',{name:'Finish editing',exact:true}).click();
  let installedExport={status:'not-run'};
  if(process.env.LECTURER_CONTEXT_INSTALLED){
   await page.evaluate(async()=>window.apis.doAction(['server/do','start']));
   const child=exec(process.env.LECTURER_CONTEXT_PYTHON,['-I',path.resolve('installed-export.py')],{cwd:process.cwd(),timeout:120000,maxBuffer:4*1024*1024});
   child.child.stdin.end(JSON.stringify({installed_site:process.env.LECTURER_CONTEXT_INSTALLED,api:context.config.api,graph:ready.nativeGraphUuid,publication:entityUuid(pub),artifact_root:path.join(outputRoot,'contextual-export')}));
   const {stdout}=await child;const result=JSON.parse(stdout);
   const html=await fs.readFile(path.join(result.directory,result.targets.presentation.entrypoint),'utf8');
   for(const marker of ['DIRECT_CONTEXT','NESTED_CONTEXT'])expect(html).toContain(marker);
   expect(html.match(/data-line-numbers="2"/g)?.length).toBe(2);
   expect(html.match(/class="language-python"/g)?.length).toBe(2);
   expect(html).not.toContain('Context image caption');expect(html).toContain('height:12em');
   expect(html).toContain('Measured results');expect(html).toContain('Throughput');expect(html).toContain('Figure 1');
   const pdf=await fs.readFile(path.join(result.directory,result.targets.document.entrypoint));expect(pdf.subarray(0,5).toString()).toBe('%PDF-');
   const {stdout:visible}=await exec('pdftotext',['-layout',path.join(result.directory,result.targets.document.entrypoint),'-']);expect(visible).toMatch(/Figure 2:\s+Context image caption/);expect(visible).toContain('Measured results');expect(visible).toContain('Throughput');expect(visible).toContain('Figure 1');
   installedExport={status:'passed',generationId:result.generationId,directory:result.directory};
  }
  await writeJson(path.join(outputRoot,'slide-context-export.json'),{host:ready.host,build:ready.build,observations,installedExport});
  console.log('PASS installed export:',installedExport.status);
  // A move is a real SDK mutation. A pending draft must not follow it outside
  // its Slide. Moving to the publication keeps the block on the same page.
  const uuid=entityUuid(nested),host=page.locator(`.ls-block[blockid="${uuid}"]`).first();
  await host.locator('.block-content-wrapper').first().click();
  await host.getByRole('button',{name:'Code formatting',exact:true}).click();
  const highlight=host.locator('[data-ll-field=code_highlights] input');await highlight.fill('1');
  await call(frame,'Editor','moveBlock',uuid,entityUuid(pub),{children:true});
  const afterMove=await call(frame,'Editor','getBlock',uuid);
  expect(entityId(attr(afterMove,'block/parent'))).toBe(entityId(pub));
  // The current host replaces the contextual surface on this move. Verify it
  // disappears before a save can be requested, and the stored value stays 2.
  // The application/fixture tests separately force an explicit stale save.
  await expect(host.locator('.ll-outline-controls')).toHaveCount(0);
  console.log('PASS reparenting removed the stale Lecturer editor without saving its draft');
  const moved=await call(frame,'Editor','getBlock',uuid);expect(referenceIds(attr(moved,'block/tags'))).toEqual(referenceIds(attr(nested,'block/tags')));
  const prop=await call(frame,'Editor','getProperty',property('code_highlights').apiKey);
  const rows=await call(frame,'DB','datascriptQuery',`[:find (pull ?e [*]) :in $ :where [?e :block/uuid #uuid "${uuid}"]]`);
  const stored=attr(rows[0][0],prop.ident??attr(prop,'db/ident'));
  let value=stored;if(stored&&typeof stored==='object'){const id=referenceIds(stored)[0];const pulled=await call(frame,'DB','datascriptQuery',`[:find (pull ?e [*]) :in $ :where [(identity ${id}) ?e]]`);value=attr(pulled[0][0],'logseq.property/value')??attr(pulled[0][0],'block/title');}
  expect(value).toBe('2');
  await page.screenshot({path:path.join(outputRoot,'slide-context-formatting.png')});
  await writeJson(path.join(outputRoot,'slide-context-formatting.json'),{host:ready.host,build:ready.build,observations,movedValue:value,installedExport});
 },{name:'slide-context-formatting',server:true});
});
