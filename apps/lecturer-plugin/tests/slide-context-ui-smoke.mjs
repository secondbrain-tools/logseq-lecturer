/** Compiled-bundle browser fixture; not a real Logseq acceptance substitute. */
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const parts=await Promise.all(['src/sha1.js','src/conditions.js','src/model.js','tests/mock-gateway.js','tests/browser-fixture.js'].map(async name=>(await fs.readFile(path.join(root,name),'utf8')).replace(/^import .*?;\n/gm,'').replace(/^export /gm,'')));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1040,height:850}});page.setDefaultTimeout(30000);
const output=path.join(root,'output/playwright/slide-context');await fs.mkdir(output,{recursive:true});
const errors=[];page.on('pageerror',e=>errors.push(String(e)));
try{
 await page.setContent('<!doctype html><html><head></head><body></body></html>');
 await page.evaluate(()=>{if(!crypto.randomUUID)crypto.randomUUID=()=>{const a=crypto.getRandomValues(new Uint8Array(16));a[6]=(a[6]&15)|64;a[8]=(a[8]&63)|128;const s=[...a].map(x=>x.toString(16).padStart(2,'0')).join('');return s.slice(0,8)+'-'+s.slice(8,12)+'-'+s.slice(12,16)+'-'+s.slice(16,20)+'-'+s.slice(20);};window.__fixtureOptions={settings:{outlineMode:'minimal',nativeAuthoring:false,enableStyles:false}};});
 await page.addScriptTag({content:'(()=>{'+parts.join('\n')+'})();'});
 await page.evaluate(()=>{const original=logseq.provideStyle;logseq.provideStyle=s=>{original(s);let style=document.getElementById('fixture-'+s.key);if(!style){style=document.createElement('style');style.id='fixture-'+s.key;document.head.append(style);}style.textContent=s.style;};});
 await page.addScriptTag({content:(await fs.readFile(path.join(root,'dist/index.js'),'utf8')).replace('outline.start();','globalThis.__probeOutline=outline;outline.start();')});
 await page.waitForFunction(()=>document.getElementById('report').textContent.includes('Ready.'));
 await page.locator('#setup-status button[data-action=review]:visible').click();await page.locator('#confirm-install').click();await page.waitForFunction(()=>document.getElementById('report').textContent.includes('Installation complete.'));
 await page.evaluate(()=>{
  document.getElementById('app').hidden=true;
  const g=__fixture.memory,all=[...g.entities.values()],tag=key=>all.find(e=>e.kind==='tag'&&e['block/title']==='ll.'+key);
  const pub=g.insert({'block/title':'Context publication','block/tags':[tag('Lecture')['db/id']]});
  const slide=g.insert({'block/title':'Slide','block/tags':[tag('Slide')['db/id']],'block/parent':pub['db/id']});
  const container=g.insert({'block/title':'Container','block/parent':slide['db/id']});
  window.__contextCode=g.insert({'block/title':'```python\nprint(1)\nprint(2)\n```','block/parent':container['db/id']});
  window.__contextMixed=g.insert({'block/title':'```js\nx=1\n```\n![image](sample.png)','block/parent':slide['db/id']});
  window.__outsideCode=g.insert({'block/title':'```js\nx=1\n```','block/parent':pub['db/id']});
  const host=(id,node)=>{const h=document.createElement('section');h.id=id;h.className='ls-block';h.setAttribute('blockid',node['block/uuid']);h.innerHTML='<div class="block-content-wrapper" tabindex="0"><pre>'+node['block/title']+'</pre></div><div class="ls-properties-area"><div class="ls-new-property"><button class="jtrigger"><svg class="ti-plus"></svg>Add property</button></div></div>';return h;};
  const slideHost=host('context-slide',slide),containerHost=host('context-container',container);document.body.append(slideHost);slideHost.append(containerHost);containerHost.append(host('context-code',__contextCode));slideHost.append(host('context-mixed',__contextMixed));document.body.append(host('outside-code',__outsideCode));
  const table=g.insert({'block/title':'Table','block/tags':[tag('Block.Table')['db/id']],'block/parent':slide['db/id']});const tableHost=host('context-table',table);slideHost.append(tableHost);
  for(let i=0;i<8;i++){const row=g.insert({'block/title':'Ordinary table text '+(i+1),'block/parent':table['db/id']});const h=host('dense-row-'+i,row);h.querySelector('.ls-properties-area').remove();tableHost.append(h);}

  const style=document.createElement('style');style.textContent='body{font:14px system-ui;margin:24px;background:var(--ls-primary-background-color);color:var(--ls-primary-text-color)}.ls-block{margin:20px 0;padding:12px;border:1px solid var(--ls-border-color)}pre{white-space:pre-wrap;background:var(--ls-secondary-background-color);color:var(--ls-primary-text-color);padding:12px;border-radius:4px}.ls-new-property button{font:inherit;padding:4px 8px;background:transparent;color:inherit;width:auto;min-height:28px}.ls-new-property svg{width:14px;height:14px}.ll-control-grid{max-width:100%}';document.head.append(style);logseq.updateSettings({enableStyles:true});
 });
 await page.waitForFunction(()=>document.querySelector('#context-code > .ll-outline-controls'));
 await page.waitForFunction(()=>getComputedStyle(document.querySelector('#context-slide > .ll-outline-controls .ll-type-label'),'::before').content.includes('Slide')&&getComputedStyle(document.querySelector('#context-table > .ll-outline-controls .ll-type-label'),'::before').content.includes('Table'));
 assert.equal(await page.locator('[id^=dense-row-] > .ll-outline-controls').count(),0,'plain descendants have no contextual surface');
 assert.equal(await page.locator('.ll-outline-controls[data-ll-contextual=true]:visible').count(),0,'idle plain/code/media blocks must not each reserve a helper row');
 for(const id of ['dense-row-0','dense-row-1']){
  await page.locator('#'+id+' > .block-content-wrapper').focus();
  assert.equal(await page.locator('.ll-outline-controls[data-ll-contextual=true]:visible').count(),0,'ordinary text stays free of helpers even when active');
 }
 await page.locator('#outside-code > .block-content-wrapper').focus();
 assert.equal(await page.locator('.ll-outline-controls[data-ll-contextual=true]:visible').count(),0);
 const writesBefore=await page.evaluate(()=>__fixture.memory.writes.length);
 for(const mode of ['edit','auto','minimal']){
  await page.evaluate(mode=>logseq.updateSettings({outlineMode:mode}),mode);
  assert.equal(await page.locator('.ll-outline-controls[data-ll-contextual=true]:visible').count(),0,'changing the default mode must not open every contextual editor');
 }
 assert.equal(await page.evaluate(()=>__fixture.memory.writes.length),writesBefore,'discovery and selection do not write graph data');
 await page.screenshot({path:path.join(output,'dense-idle.png'),fullPage:true});
 const host=page.locator('#context-code');
 await host.locator('.block-content-wrapper').focus();
 await host.getByRole('button',{name:'Code formatting',exact:true}).focus();await page.keyboard.press('Enter');
 await host.locator('[data-ll-field=code_line_numbers] .ll-toggle').waitFor({state:'visible'});
 assert.equal(await host.locator('[data-ll-field=code_highlights] input').isVisible(),true);
 for(const key of ['visibility','view','reveal_step','reveal_effect','figure_caption'])assert.equal(await host.locator('[data-ll-field='+key+']').count(),0);
 await host.getByRole('button',{name:'Property actions',exact:true}).click();assert.equal(await page.getByRole('menuitem',{name:/preset/i}).count(),0);await page.keyboard.press('Escape');
 assert.equal(await host.locator('[data-ll-field=code_width] input').isVisible(),false);
 assert.equal(await page.locator('#outside-code .ll-outline-controls').count(),0);
 assert.equal(await host.locator('.ls-new-property').isVisible(),true);
 const lineNumbers=host.locator('[data-ll-field=code_line_numbers] .ll-toggle');assert.equal(await lineNumbers.getAttribute('aria-pressed'),'false');await lineNumbers.click();
 await page.waitForFunction(()=>{const p=[...__fixture.memory.entities.values()].find(e=>e.apiKey==='logseq_lecturer_code_line_numbers');return __contextCode[p['db/ident']]===true;});
 const highlights=host.locator('[data-ll-field=code_highlights] input');await highlights.fill('2');await highlights.press('Enter');
 await page.waitForFunction(()=>{const p=[...__fixture.memory.entities.values()].find(e=>e.apiKey==='logseq_lecturer_code_highlights');return __contextCode[p['db/ident']]==='2';});
 for(const [theme,background,foreground,border]of [['light','#ffffff','#202020','#b8b8b8'],['dark','#202020','#eeeeee','#626262']]){
  await page.evaluate(({theme,background,foreground,border})=>{document.documentElement.dataset.theme=theme;for(const [k,v]of Object.entries({'--ls-primary-background-color':background,'--ls-secondary-background-color':background,'--ls-primary-text-color':foreground,'--ls-secondary-text-color':foreground,'--ls-border-color':border,'--ls-menu-hover-color':border}))document.documentElement.style.setProperty(k,v);},{theme,background,foreground,border});
  await page.screenshot({path:path.join(output,theme+'.png'),fullPage:true});
 }
 await page.setViewportSize({width:390,height:850});await page.screenshot({path:path.join(output,'narrow.png'),fullPage:true});
 assert.ok(await host.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
 await host.getByRole('button',{name:'Finish editing',exact:true}).click();
 assert.match(await host.locator('.ll-value-summary').innerText(),/Code line numbers: Yes/);
 assert.match(await host.locator('.ll-value-summary').innerText(),/Code highlighted lines: 2/);
 assert.equal(await page.evaluate(()=>__contextCode['block/tags']?.length??0),0);
 await page.setViewportSize({width:1040,height:850});
 const table=page.locator('#context-table > .ll-outline-controls');
 assert.equal(await table.count(),1);assert.equal(await table.locator('.ll-formatting-entry').count(),0);
 await page.locator('#context-table > .block-content-wrapper').focus();
 await table.getByRole('button',{name:'Edit properties',exact:true}).focus();await page.keyboard.press('Enter');
 console.log('Table opened:',await table.getAttribute('data-ll-mode')); 
 await table.locator('[data-ll-tab=tag]').click();
 const caption=table.locator('[data-ll-field=figure_caption] input');await caption.fill('Table results');await caption.press('Enter');
 await page.waitForFunction(()=>{const g=__fixture.memory,p=[...g.entities.values()].find(e=>e.apiKey==='logseq_lecturer_figure_caption');return [...g.entities.values()].some(n=>n[p['db/ident']]==='Table results');});
 assert.equal(await page.locator('#context-table > .ll-outline-controls').count(),1);
 await table.getByRole('button',{name:'Set Caption per output'}).click();
 const screen=table.locator('[data-ll-field=presentation_figure_caption] input');
 const paper=table.locator('[data-ll-field=document_figure_caption] input');
 assert.equal(await screen.inputValue(),'Table results');
 assert.equal(await paper.inputValue(),'Table results');
 await screen.fill('');await screen.press('Enter');
 await page.waitForFunction(()=>{const g=__fixture.memory,ident=k=>[...g.entities.values()].find(e=>e.apiKey==='logseq_lecturer_'+k)['db/ident'];
 return [...g.entities.values()].some(n=>n[ident('document_figure_caption')]==='Table results'&&!n[ident('figure_caption')]);});
 assert.equal(await screen.inputValue(),'');
 assert.equal(await paper.inputValue(),'Table results');
 await table.getByRole('button',{name:'Finish editing',exact:true}).click();
 const mixed=page.locator('#context-mixed');await mixed.locator('.block-content-wrapper').focus();await mixed.getByRole('button',{name:/formatting/}).click();
 assert.equal(await mixed.locator('[data-ll-tab=code]').isVisible(),true);assert.equal(await mixed.locator('[data-ll-tab=image]').isVisible(),true);
 // Media size: one size per output; its fields follow the chosen size, and cropping
 // appears only for a complete fixed frame (media-sizing).
 await mixed.locator('[data-ll-tab=image]').click();
 const visible=key=>mixed.locator(`[data-ll-field=${key}]`).isVisible();
 await mixed.locator('[data-ll-field=presentation_media_size]').waitFor({state:'visible',timeout:5000});
 assert.equal(await visible('document_media_size'),true);
 // One Size group with a presentation row above a document row, each with its output mark.
 assert.equal(await mixed.locator('.ll-group-row[data-ll-row=presentation] [data-ll-field=presentation_media_size]').count(),1);
 assert.equal(await mixed.locator('.ll-group-row[data-ll-row=document] [data-ll-field=document_media_size]').count(),1);
 assert.equal(await mixed.locator('.ll-group-row[data-ll-row=presentation] > .ll-output-mark').getAttribute('aria-label'),'Presentation');
 assert.deepEqual(await mixed.locator('[data-ll-field=presentation_media_size] [role=radio]').allInnerTexts(),['Fit','Fill','Fixed','Original']);
 // Caption stands on the second line beside the size rows, not in a third row.
 assert.equal(await mixed.locator('.ll-group-line[data-ll-line="2"] [data-ll-field=figure_caption]').count(),1);
 await page.setViewportSize({width:1500,height:850});
 const rows=await mixed.locator('.ll-ribbon-panel').evaluate(panel=>{const size=panel.querySelector('[data-ll-row=document]').getBoundingClientRect(),caption=panel.querySelector('[data-ll-field=figure_caption]').getBoundingClientRect();return {size:Math.round(size.top),sizeBottom:Math.round(size.bottom),caption:Math.round(caption.top)};});
 assert.ok(rows.caption<rows.sizeBottom,JSON.stringify(rows));
 assert.ok(await mixed.locator('[data-ll-field=figure_caption] input').evaluate(el=>el.getBoundingClientRect().width>=el.ownerDocument.defaultView.parseFloat(getComputedStyle(el).fontSize)*20),'caption grows into free width');
 await mixed.screenshot({path:path.join(output,'image-tab.png')});await page.setViewportSize({width:1040,height:850});
 assert.equal(await visible('presentation_media_preferred_height'),true);assert.equal(await visible('document_media_max_height'),true);
 for(const key of ['presentation_media_width','media_fit','presentation_media_autoscale','media_width'])assert.equal(await visible(key),false,key);
 await mixed.locator('[data-ll-field=presentation_media_size] [data-ll-option=fixed]').click();
 await mixed.locator('[data-ll-field=presentation_media_width]').waitFor({state:'visible',timeout:5000});
 assert.equal(await visible('presentation_media_preferred_height'),false);assert.equal(await visible('media_fit'),false);
 // A plain number is completed to em; a value with a unit is stored as entered.
 for(const [key,value] of [['presentation_media_width','30'],['presentation_media_height','300px']]){const input=mixed.locator(`[data-ll-field=${key}] input`);assert.equal(await input.getAttribute('placeholder'),'e.g. 2em');await input.fill(value);await input.press('Enter');}
 await page.waitForFunction(()=>{const p=[...__fixture.memory.entities.values()].find(e=>e.apiKey==='logseq_lecturer_presentation_media_width');return __contextMixed[p['db/ident']]==='30em';});
 assert.equal(await mixed.locator('[data-ll-field=presentation_media_width] input').inputValue(),'30em');
 // Leaving with Tab stores the completed value and shows it while focus is already in the next control.
 {const input=mixed.locator('[data-ll-field=presentation_media_height] input');await input.fill('12');await input.press('Tab');
  await page.waitForFunction(()=>{const p=[...__fixture.memory.entities.values()].find(e=>e.apiKey==='logseq_lecturer_presentation_media_height');return __contextMixed[p['db/ident']]==='12em';});
  let shown='';for(let i=0;i<40&&shown!=='12em';i++){shown=await mixed.locator('[data-ll-field=presentation_media_height] input').inputValue();if(shown!=='12em')await page.waitForTimeout(50);}
  assert.equal(shown,'12em','the field shows the completed length after leaving it');}
 await mixed.locator('[data-ll-field=media_fit]').waitFor({state:'visible',timeout:5000});
 const crop=mixed.locator('[data-ll-field=media_fit] .ll-toggle');
 assert.equal(await crop.locator('.ll-visually-hidden').innerText(),'Crop to fill');assert.equal(await crop.locator('[data-ll-glyph=crop]').count(),1);
 await crop.focus();await page.keyboard.press('Shift+F10');
 assert.deepEqual(await page.locator('.ll-explicit-menu [role=menuitem]').allInnerTexts(),['Fill frame and crop edges','Show whole image']);await page.keyboard.press('Escape');
 await page.locator('.ll-explicit-menu').waitFor({state:'detached'});
 // Crop to fill stores Fill frame; clearing the height hides the toggle and preserves the stored value.
 const fitValue=()=>page.evaluate(()=>{const all=[...__fixture.memory.entities.values()],p=all.find(e=>e.apiKey==='logseq_lecturer_media_fit'),v=__contextMixed[p['db/ident']];return v==null?null:all.find(e=>e['db/id']===v)?.['block/title']??v;});
 await crop.click();await page.waitForFunction(()=>{const all=[...__fixture.memory.entities.values()],p=all.find(e=>e.apiKey==='logseq_lecturer_media_fit');return __contextMixed[p['db/ident']]!=null;});
 const fitLabel=await fitValue();assert.ok(fitLabel,'cropping stored');
 const heightInput=mixed.locator('[data-ll-field=presentation_media_height] input');await heightInput.fill('');await heightInput.press('Enter');
 await mixed.locator('[data-ll-field=media_fit]').waitFor({state:'detached'});
 assert.equal(await fitValue(),fitLabel,'the stored cropping value is preserved while the frame is incomplete');
 await mixed.locator('[data-ll-tab=code]').click();
 assert.equal(await visible('presentation_media_size'),false);
 assert.match(await mixed.locator('.ll-formatting-scope').innerText(),/whole Logseq block/);
 // The inspector uses the same guard when inline controls are disabled.
 await page.evaluate(async()=>{logseq.updateSettings({inlineControls:false});document.getElementById('app').hidden=false;await __probeOutline.openInspector(__contextMixed['block/uuid'],'code_highlights');});
 await page.locator('#field-code_highlights').waitFor({state:'visible'});
 await page.locator('#field-code_highlights').fill('1');
 await page.locator('.field-row').filter({has:page.locator('#field-code_highlights')}).getByRole('button',{name:'Save',exact:true}).click();
 await page.waitForFunction(()=>{const p=[...__fixture.memory.entities.values()].find(e=>e.apiKey==='logseq_lecturer_code_highlights');return __contextMixed[p['db/ident']]==='1';});
 await page.evaluate(()=>{document.getElementById('app').hidden=true;logseq.updateSettings({inlineControls:true});});
 // Reparent after a draft opens. Production save rereads ancestry before writing.
 await host.locator('.block-content-wrapper').focus();await host.getByRole('button',{name:'Code formatting',exact:true}).click();await highlights.fill('1');
 await page.evaluate(()=>{delete __contextCode['block/parent'];});await highlights.press('Enter');
 await host.locator('.ll-status.ll-error').waitFor();assert.match(await host.locator('.ll-status').innerText(),/context|type changed/i);
 assert.deepEqual(errors,[]);
 console.log('PASS: dense idle outline without inherited labels or helper rows; exact-block activation in all modes; contextual discovery, keyboard, unset fields, progressive details, native controls, save/read-back, summary, mixed content, narrow themes and stale-move rejection (simulated host)');
}catch(error){await page.screenshot({path:path.join(output,'failure.png'),fullPage:true});console.error('Table HTML:',await page.locator('#context-table > .ll-outline-controls').innerHTML().catch(String));console.error('Fixture report:',(await page.locator('#report').innerText().catch(String)).slice(-3000));console.error('Browser errors:',errors);throw error;}finally{await browser.close();}
