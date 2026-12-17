/** Regression for native host clipping/containing blocks and restored detail views. */
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
const root=path.resolve(import.meta.dirname,'..');
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:900,height:650}});
try{
 await page.setContent('<!doctype html><html><head></head><body style="font:14px system-ui;margin:20px"><div id="host" style="margin-top:90px;width:440px;height:85px;transform:translateX(60px);contain:paint;overflow:hidden"><div id="ribbon" style="display:flex;gap:20px"></div></div><button id="outside">Outside</button></body></html>');
 const strip=text=>text.replace(/^import .*$/gm,'').replace(/^export /gm,'');
 const source=strip(await fs.readFile(path.join(root,'config/glyphs.js'),'utf8'))+strip(await fs.readFile(path.join(root,'src/ribbon-view.js'),'utf8'));
 await page.addScriptTag({content:source+`;window.__detailState={};const style=document.createElement('style');style.textContent=RIBBON_STYLE;document.head.append(style);const ribbon=document.getElementById('ribbon');for(const [key,label,detail]of [['layout','Presentation','Layout options'],['presentation','Slide elements','Decoration']]){const info={tab:key,key,label,detail};const group=ribbonGroup(document,info);ribbon.append(group);const body=ribbonFieldContainer(document,group,info,__detailState);const field=document.createElement('label');field.className='ll-control-field';field.textContent=detail;const input=document.createElement('input');input.setAttribute('aria-label',detail);field.append(input);body.append(field);}window.__restore=()=>{const group=ribbon.firstElementChild;group.remove();ribbon.prepend(group);updateDetailIndicators(ribbon);};`});
 const layout=page.locator('details').filter({has:page.getByLabel('Layout options',{exact:true})}),decoration=page.locator('details').filter({has:page.getByLabel('Decoration',{exact:true})});
 const reachable=async detail=>{
  await page.waitForFunction(()=>[...document.querySelectorAll('details[open] .ll-detail-body')].every(el=>el.matches(':popover-open')));
  assert.equal(await detail.evaluate(el=>el.open),true);
  const r=await detail.locator('.ll-detail-body').evaluate(el=>{const r=el.getBoundingClientRect();return {left:r.left,top:r.top,right:r.right,bottom:r.bottom,visible:el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)),width:innerWidth,height:innerHeight};});
  assert.ok(r.visible,JSON.stringify(r));assert.ok(r.left>=0&&r.top>=0&&r.right<=r.width&&r.bottom<=r.height,JSON.stringify(r));
 };
 await layout.locator('summary').click();await reachable(layout);await page.getByLabel('Layout options',{exact:true}).fill('Draft survives');
 await page.evaluate(()=>__restore());await reachable(layout);assert.equal(await page.getByLabel('Layout options',{exact:true}).inputValue(),'Draft survives');
 await page.keyboard.press('Escape');assert.equal(await layout.evaluate(el=>el.open),false);
 await decoration.locator('summary').focus();await page.keyboard.press('Enter');await reachable(decoration);await page.keyboard.press('Escape');
 await layout.locator('summary').click();await reachable(layout);await decoration.locator('summary').click();await reachable(decoration);assert.equal(await layout.evaluate(el=>el.open),false);
 await page.locator('#outside').click();assert.equal(await decoration.evaluate(el=>el.open),false);
 await layout.locator('summary').click();await reachable(layout);
 const output=path.join(root,'output/playwright/ribbon-layout');await fs.mkdir(output,{recursive:true});await page.screenshot({path:path.join(output,'detail-transformed-host.png')});
 console.log('PASS: pointer/keyboard detail opening, viewport and hit testing under transformed/clipped host; reattachment, drafts, Escape and outside close');
}finally{await browser.close();}
