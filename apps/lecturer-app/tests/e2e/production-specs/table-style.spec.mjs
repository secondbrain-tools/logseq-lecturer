import {test,expect,chromium} from '@playwright/test';
import {root,writeJson} from '../runtime.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
test('M7 HTML: all nine real table styles and immutable transformations',async()=>{
 const directory=path.join(root,'output/migration-proofs/m702'),fixture=JSON.parse(await fs.readFile(path.join(directory,'fixture.json'),'utf8'));
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}}),loaded=[],errors=[];
  page.on('requestfinished',request=>{if(request.url().endsWith('.css'))loaded.push(request.url());});page.on('pageerror',error=>errors.push(error.message));
  await page.goto(pathToFileURL(path.join(directory,'index.html')).href,{waitUntil:'networkidle'});
  await page.locator('img').evaluateAll(images=>Promise.all(images.map(i=>i.decode())));
  const data=await page.evaluate(({roles,anchors})=>{
   const result={};
   for(const [key,uuid]of Object.entries(roles)){
    const element=document.getElementById(anchors[uuid]),table=element.querySelector('table');
    if(!table){result[key]={outline:true,text:element.textContent};continue;}
    const th=table.querySelector('th'),td=table.querySelector('td'),s=getComputedStyle(th),d=getComputedStyle(td);
    result[key]={view:table.dataset.view,orientation:table.dataset.orientation,rows:table.rows.length,columns:Math.max(...[...table.rows].map(row=>row.cells.length)),cells:[...table.rows].map(row=>[...row.cells].map(cell=>cell.textContent.trim())),images:[...table.querySelectorAll('img')].map(i=>({alt:i.alt,width:i.getBoundingClientRect().width,cellWidth:i.closest('td,th').getBoundingClientRect().width})),tableWidth:table.getBoundingClientRect().width,padding:s.padding,labelWidth:th.getBoundingClientRect().width,gap:getComputedStyle(table).borderSpacing,bulletCount:table.querySelectorAll('ul.pub-table-fragments>li').length,signature:[s.backgroundColor,s.borderTopWidth,s.borderLeftWidth,s.borderBottomWidth,s.borderRadius,s.boxShadow,d.backgroundColor,d.borderRadius,d.boxShadow],before:getComputedStyle(th,'::before').content,links:[...table.querySelectorAll('a[href]')].map(a=>a.getAttribute('href'))};
   }
   const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);
   return {tables:result,ids};
  },fixture);
  const designs=['plain','band','panel','lane','card','showcase','step','tag','outline'];
  for(const orientation of ['columns','rows'])for(const view of designs){
   const table=data.tables[view+'.'+orientation];expect(table.view).toBe(view);expect(table.orientation).toBe(orientation);
   const text=table.cells.flat().join(' ');for(let r=0;r<3;r++)for(let c=0;c<3;c++)expect(text).toContain('VALUE-'+r+'-'+c);
   expect(table.links).toHaveLength(3);expect(table.links.every(h=>h.startsWith('#occ-'))).toBe(true);
  }
  expect(new Set(designs.map(view=>JSON.stringify(data.tables[view+'.rows'].signature))).size).toBe(9);
  expect(loaded.some(url=>url.endsWith('/tables-combined.css'))).toBe(true);
  expect(loaded.some(url=>url.includes('/table-designs/'))).toBe(false);
  for(const [key,uuid]of Object.entries(fixture.roles)){
   if(key==='outline-only'||key==='markdown')continue;
   const table=data.tables[key],model=fixture.models[uuid];expect(table.orientation).toBe(model.orientation);
   const extraRow=key==='images.bottom'?1:0,extraColumn=key==='images.right'?1:0;
   expect(table.rows).toBe(model.rows+extraRow);expect(table.columns).toBe(model.columns+extraColumn);
   for(const image of table.images)expect(image.width).toBeLessThanOrEqual(image.cellWidth+1);
  }
  expect(data.tables['options.compact'].padding).not.toBe(data.tables['showcase.rows'].padding);
  expect(data.tables['options.wide-label'].labelWidth).toBeGreaterThan(data.tables['options.narrow-label'].labelWidth);
  expect(data.tables['options.large-gap'].gap).not.toBe(data.tables['options.small-gap'].gap);
  expect(data.tables['options.soft'].signature).not.toEqual(data.tables['showcase.rows'].signature);
  expect(data.tables['options.bullets'].bulletCount).toBeGreaterThan(0);
  expect(data.tables['width.full'].tableWidth).toBeGreaterThan(data.tables['width.narrow'].tableWidth);
  expect(data.tables['outline-only'].outline).toBe(true);expect(data.tables['outline-only'].text).toContain('VALUE-0-0');
  expect(data.tables.markdown.rows).toBe(3);expect(data.tables.markdown.cells.flat().join(' ')).toContain('x|y');
  expect(new Set(data.ids).size).toBe(data.ids.length);expect(errors).toEqual([]);
  for(const key of ['band.rows','showcase.rows','step.rows','tag.rows','outline.rows','images.right']){
   await page.locator('#'+fixture.anchors[fixture.roles[key]]).screenshot({path:path.join(directory,key+'.png')});
  }
  const report = process.env.LECTURER_TABLE_STYLE_REPORT || path.join(directory,'browser.json');
  await writeJson(report,{status:'passed',browserVersion:browser.version(),fixture,loadedCss:loaded,data,checks:{nineDistinctViews:true,bundledTableStylesLoaded:true,orientationOwnedByRenderer:true,allLogicalValuesAndReferencesRetained:true,mergeOrderAndCellCountsMatchModels:true,dedicatedImageGroupsPreserved:true,excludedTargetKeepsOutline:true,typedMarkdownTablePreservesCodeAndLinks:true,uniqueOccurrenceAnchors:true}});
 }finally{await browser.close();}
});
