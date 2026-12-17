/** Rendered organization and detail editing, using the actual compiled plugin and SDK fixture. */
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
const root=path.resolve(import.meta.dirname,'..');
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const parts=await Promise.all(['src/sha1.js','src/conditions.js','src/model.js','tests/mock-gateway.js','tests/browser-fixture.js'].map(async name=>(await fs.readFile(path.join(root,name),'utf8')).replace(/^import .*?;\n/gm,'').replace(/^export /gm,'')));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1200,height:1000}});page.setDefaultTimeout(30000);
const errors=[];page.on('pageerror',e=>errors.push(String(e)));
const output=path.join(root,'output/playwright/ribbon-layout');await fs.mkdir(output,{recursive:true});
const longComponentId='slide-interactive-transformer-architecture-with-embeddings-and-attention-heads';
async function checkAppTitle(editor, expectedName, id, wraps=false){
 const title=editor.locator('.ll-app-component-heading');
 const name=title.locator('.ll-app-component-name');
 await name.filter({hasText:expectedName}).waitFor();
 assert.equal(await name.textContent(),expectedName);
 assert.equal(await title.locator('.ll-app-component-kind').textContent(),'App Component');
 assert.equal(await title.locator('[data-ll-glyph=plug]').getAttribute('aria-hidden'),'true');
 assert.equal(await title.getAttribute('title'),id);
 const layout=await title.evaluate(element=>{
  const name=element.querySelector('.ll-app-component-name'),kind=element.querySelector('.ll-app-component-kind');
  return {nameSize:parseFloat(getComputedStyle(name).fontSize),kindSize:parseFloat(getComputedStyle(kind).fontSize),
    nameBottom:name.getBoundingClientRect().bottom,kindTop:kind.getBoundingClientRect().top,
    lines:name.getBoundingClientRect().height/parseFloat(getComputedStyle(name).lineHeight),
    fits:element.scrollWidth<=element.clientWidth+1};
 });
 assert.ok(layout.nameSize>layout.kindSize&&layout.nameBottom<=layout.kindTop+1&&layout.fits);
 if(wraps)assert.ok(layout.lines>1.5, JSON.stringify(layout));
}
// Choice fields render a visual control over a hidden canonical select; '' activates the stored choice to reset it.
const choose=async(field,key)=>{const radio=field.locator(key===''?'.ll-choice [role=radio][aria-checked=true]':`.ll-choice [data-ll-option="${key}"]`);if(await radio.count())await radio.first().click();else await field.locator('select').selectOption(key);};
try{
 await page.setContent('<!doctype html><html><head></head><body></body></html>');
 await page.evaluate(()=>{if(!crypto.randomUUID)crypto.randomUUID=()=>{const a=crypto.getRandomValues(new Uint8Array(16));a[6]=(a[6]&15)|64;a[8]=(a[8]&63)|128;const s=[...a].map(x=>x.toString(16).padStart(2,'0')).join('');return s.slice(0,8)+'-'+s.slice(8,12)+'-'+s.slice(12,16)+'-'+s.slice(16,20)+'-'+s.slice(20);};window.__fixtureOptions={settings:{outlineMode:'edit',nativeAuthoring:false,enableStyles:false}};});
 await page.addScriptTag({content:'(()=>{'+parts.join('\n')+'})();'});
 await page.evaluate(()=>{const original=logseq.provideStyle;logseq.provideStyle=s=>{original(s);let style=document.getElementById('fixture-'+s.key);if(!style){style=document.createElement('style');style.id='fixture-'+s.key;document.head.append(style);}style.textContent=s.style;};});
 await page.addScriptTag({content:(await fs.readFile(path.join(root,'dist/index.js'),'utf8')).replace('outline.start();','globalThis.__probeOutline=outline;outline.start();')});
 await page.waitForFunction(()=>document.getElementById('report').textContent.includes('Ready.'));
 await page.locator('#setup-status button[data-action=review]:visible').click();await page.locator('#confirm-install').click();await page.waitForFunction(()=>document.getElementById('report').textContent.includes('Installation complete.'));
 await page.evaluate(()=>{
  document.getElementById('app').hidden=true;document.body.style.cssText='font:13px system-ui;margin:20px;color:#24313b;background:#fff';
  const g=__fixture.memory,all=()=>[...g.entities.values()],tag=k=>all().find(e=>e.kind==='tag'&&e['block/title']==='ll.'+k),prop=k=>all().find(e=>e.apiKey==='logseq_lecturer_'+k);
  const choice=(k,label)=>all().find(e=>e.kind==='choice'&&e['block/parent']===prop(k)['db/id']&&e['block/title']===label)['db/id'];
  window.__ribbonScenes={};window.__ribbonProps={prop,choice};
  for(const [id,type,title]of [['publication','Lecture','Lecture'],['slide','Slide','Title slide'],['block','Block','Block'],['table','Block.Table','Table'],['image','Block','![Image](image.png)'],['video','Block','![Video](movie.webm)'],['diagram','Block','{{renderer :drawio, diagram.svg}}'],['chapter','Chapter','Chapter'],['contents','Block.Contents','Contents'],['profile','DesignProfile','Design profile'],['source','Source','Source'],['component','Block.AppComponent','Slide demo']]){
   const node=g.insert({'block/title':title,'block/tags':[tag(type)['db/id']]});__ribbonScenes[id]=node;
   if(id==='slide')node['block/parent']=__ribbonScenes.publication['db/id'];
   const host=document.createElement('section');host.id='scene-'+id;host.className='ls-block';host.setAttribute('blockid',node['block/uuid']);host.style.cssText='margin:20px 0;padding:10px;border:1px solid #ccd4da;max-width:100%;box-sizing:border-box';host.innerHTML='<div class="block-content-wrapper">'+title+'</div><div class="ls-properties-area"><span>Native properties</span></div>';document.body.append(host);
  }
  __ribbonScenes.publication[prop('visibility')['db/ident']]=choice('visibility','Hidden');
  __ribbonScenes.publication[prop('design_profile')['db/ident']]=__ribbonScenes.profile['db/id'];
  __ribbonScenes.profile[prop('apps')['db/ident']]='["llm-explainer"]';
  __ribbonScenes.profile[prop('plugins')['db/ident']]='["laserpointer","revealjs"]';
  __ribbonScenes.component['block/parent']=__ribbonScenes.slide['db/id'];
  __ribbonScenes.component[prop('app_component_id')['db/ident']]='slide-architecture';
  document.querySelector('#scene-component').insertAdjacentHTML('beforeend',
    '<div class="block-children-container"><div>Transformer diagram</div></div>');
 });
 await page.waitForSelector('#scene-slide [data-ll-field=slide_type] [role=radiogroup]');
 assert.equal(await page.locator('#scene-slide [data-ll-tab=tag]').count(),0);
 assert.equal(await page.locator('#scene-slide [data-ll-field=slide_type] select').inputValue(),'standard');assert.equal(await page.locator('#scene-slide [data-ll-field=slide_type] [data-ll-option=standard]').getAttribute('aria-checked'),'true');assert.equal(await page.locator('#scene-slide [data-ll-field=slide_type] [data-ll-option=standard]').getAttribute('data-ll-state'),'fallback');assert.equal(await page.locator('#scene-slide [data-ll-field=slide_type] select option[value=""]').count(),0);
 assert.equal(await page.locator('#scene-slide [data-ll-tab=slide]').getAttribute('aria-selected'),'true');
 assert.equal(await page.locator('#scene-publication [data-ll-field=visibility]').count(),0);
 assert.match(await page.locator('#scene-publication .ll-publication-restriction').innerText(),/restricts export/);
 await page.locator('#scene-publication .ll-publication-restriction button').click();assert.equal(await page.locator('#scene-publication > .ls-properties-area').isVisible(),true);
 const publication=page.locator('#scene-publication');
 await publication.locator('[data-ll-tab=document]').click();
 const documentNumbering=publication.locator('[data-ll-field=document_heading_numbering] select');
 assert.equal(await documentNumbering.inputValue(),'');
 await choose(publication.locator('[data-ll-field=document_heading_numbering]'),'sections');
 await page.waitForFunction(()=>{const {prop,choice}=__ribbonProps;return __ribbonScenes.publication[prop('document_heading_numbering')['db/ident']]===choice('document_heading_numbering','Chapters + sections');});
 for(const width of [980,500,340]){
  await publication.evaluate((el,width)=>{el.style.width=width+'px';},width);
  const bounds=await publication.locator('.ll-outline-controls').evaluate(el=>({width:el.clientWidth,scroll:el.scrollWidth}));
  assert.ok(bounds.scroll<=bounds.width+1,JSON.stringify({width,bounds}));
  assert.equal(await publication.locator('[data-ll-field=document_heading_numbering] .ll-choice').isVisible(),true);
  await publication.screenshot({path:path.join(output,'publication-document-'+width+'.png')});
 }
 await publication.evaluate(el=>{el.style.width='980px';});
 await publication.locator('[data-ll-tab=contents]').click();
 const presentationNumbering=publication.locator('[data-ll-field=numbering] select');
 assert.equal(await presentationNumbering.inputValue(),'');
 await choose(publication.locator('[data-ll-field=numbering]'),'decimal');
 await page.waitForFunction(()=>{const {prop,choice}=__ribbonProps;return __ribbonScenes.publication[prop('numbering')['db/ident']]===choice('numbering','1, 2, 3');});
 assert.equal(await documentNumbering.count(),0);
 await publication.locator('[data-ll-tab=document]').click();
 assert.equal(await documentNumbering.inputValue(),'sections');
 const visibility=page.locator('#scene-block [data-ll-field=visibility] select');assert.equal(await visibility.inputValue(),'show');assert.equal(await visibility.locator('option:checked').innerText(),'Always (default)');
 assert.equal(await page.locator('#scene-block [data-ll-field=visibility]').getAttribute('data-ll-value-state'),'unset');
 await choose(page.locator('#scene-block [data-ll-field=visibility]'),'hidden');await page.waitForFunction(()=>document.querySelector('#scene-block [data-ll-field=visibility]')?.dataset.llValueState==='set');
 await choose(page.locator('#scene-block [data-ll-field=visibility]'),'show');await page.waitForFunction(()=>{const {prop,choice}=__ribbonProps;return __ribbonScenes.block[prop('visibility')['db/ident']]===choice('visibility','Show');});
 await choose(page.locator('#scene-block [data-ll-field=visibility]'),'');await page.waitForFunction(()=>document.querySelector('#scene-block [data-ll-field=visibility]')?.dataset.llValueState==='unset');
 await choose(page.locator('#scene-slide [data-ll-field=slide_type]'),'title');await page.waitForFunction(()=>{const {prop,choice}=__ribbonProps;return __ribbonScenes.slide[prop('slide_type')['db/ident']]===choice('slide_type','Title');});
 await page.locator('#scene-block [data-ll-tab=appearance]').click();const left=page.locator('#scene-block [data-ll-field=margin_left] input');assert.equal(await left.isVisible(),false);
 const sides=page.locator('#scene-block details').filter({has:page.locator('[data-ll-field=margin_left]')});await sides.locator('summary').click();await left.fill('12px');
 assert.match(await sides.locator('summary').innerText(),/unsaved/);await left.press('Escape');assert.equal(await left.isVisible(),false);
 await sides.locator('summary').click();await left.waitFor({state:'visible'});assert.equal(await left.inputValue(),'12px');await left.press('Enter');await page.waitForFunction(()=>__ribbonScenes.block[__ribbonProps.prop('margin_left')['db/ident']]==='12px');
 await page.locator('#scene-profile [data-ll-tab=composition]').click();
 const plugins=page.locator('#scene-profile [data-ll-field=plugins]');
 await plugins.evaluate(el=>{const detail=el.closest('details');if(detail)detail.open=true;});
 const pluginEntry=plugins.getByRole('textbox');
 assert.deepEqual(await plugins.locator('li code').allTextContents(),['laserpointer','revealjs']);
 await pluginEntry.fill('Not an ID');await pluginEntry.press('Enter');
 assert.match(await plugins.getByRole('alert').innerText(),/exact ID/);
 await pluginEntry.fill('revealjs');await pluginEntry.press('Enter');
 assert.match(await plugins.getByRole('alert').innerText(),/already in the list/);
 await pluginEntry.fill('rectdraw');await pluginEntry.press('Enter');
 await plugins.getByRole('button',{name:'Remove laserpointer',exact:true}).click();
 assert.equal(await page.evaluate(()=>__ribbonScenes.profile[__ribbonProps.prop('plugins')['db/ident']]),'["laserpointer","revealjs"]');
 await plugins.screenshot({path:path.join(output,'plugins-editor.png')});
 await plugins.getByRole('button',{name:'Save',exact:true}).click();
 await page.waitForFunction(()=>JSON.stringify(JSON.parse(__ribbonScenes.profile[__ribbonProps.prop('plugins')['db/ident']]))==='["revealjs","rectdraw"]');
 const component=page.locator('#scene-component');
 const appId=component.locator('[data-ll-field=app_component_app_id] input');
 await checkAppTitle(component,'Slide architecture','slide-architecture');
 const childCue=component.locator(':scope > .ll-document-fallback');
 await childCue.waitFor();
 assert.equal(await childCue.locator('strong').textContent(),'Document fallback');
 assert.match(await childCue.innerText(),/Document only.*Always/);
 assert.equal(await childCue.evaluate(el=>el.nextElementSibling.matches('.block-children-container')),true);
 assert.equal(await page.locator('#scene-block .ll-document-fallback').count(),0);
 await component.locator(':scope > .block-children-container').evaluate(area=>area.remove());
 await component.locator('.ll-outline-controls .ll-document-fallback').waitFor();
 await component.evaluate(host=>host.insertAdjacentHTML('beforeend',
   '<div class="block-children-container"><div>Transformer diagram</div></div>'));
 await childCue.waitFor();
 assert.equal(await component.locator('.ll-document-fallback').count(),1);
 assert.equal(await childCue.evaluate(el=>el.nextElementSibling.matches('.block-children-container')),true);
 await appId.waitFor({state:'attached'});
 assert.deepEqual(await appId.evaluate(el=>[...el.list.options].map(o=>o.value)),['llm-explainer']);
 await component.screenshot({path:path.join(output,'app-component-outline.png')});
 await component.evaluate((host,id)=>{
  host.style.width='340px';
  __ribbonScenes.component[__ribbonProps.prop('app_component_id')['db/ident']]=id;
  __probeOutline.schedule(0);
 },longComponentId);
 await checkAppTitle(component,'Slide interactive transformer architecture with embeddings and attention heads',longComponentId,true);
 await component.screenshot({path:path.join(output,'app-component-outline-narrow.png')});
 await component.evaluate(host=>{
  host.style.width='';
  __ribbonScenes.component[__ribbonProps.prop('app_component_id')['db/ident']]='slide-architecture';
  __probeOutline.schedule(0);
 });
 await component.locator('.ll-app-component-name').filter({hasText:'Slide architecture'}).waitFor();
 // Simple options are directly available; detailed editors still preserve their drafts above.
 await page.locator('#scene-slide [data-ll-tab=slide]').click();
 assert.equal(await page.locator('#scene-slide [data-ll-field=hide_chrome]').evaluate(el=>!!el.closest('details')),false);
 await page.evaluate(()=>{document.getElementById('scene-slide').style.width='980px';});
 // Slide tab: Layout is row 1, Show row 2, Align one column beside both; titles inline, no vertical rules.
 const slideTab=()=>page.locator('#scene-slide .ll-control-grid').evaluate(el=>{
  const box=n=>{const r=n.getBoundingClientRect();return {left:Math.round(r.left),top:Math.round(r.top),right:Math.round(r.right),bottom:Math.round(r.bottom)};};
  const groups=Object.fromEntries([...el.querySelectorAll('.ll-task-group')].map(g=>{const legend=g.querySelector(':scope>legend'),fields=g.querySelector('.ll-group-fields');
   return [legend.firstChild.textContent.trim(),{...box(g),title:box(legend),fields:box(fields),rule:getComputedStyle(g).borderInlineEndWidth}];}));
  return {width:el.clientWidth,groups};
 });
 let slideBounds=await slideTab();const {Layout,Show,Align}=slideBounds.groups;
 assert.deepEqual(Object.keys(slideBounds.groups),['Layout','Show','Align'],JSON.stringify(slideBounds));
 assert.ok(Show.top>=Layout.bottom,'Show is the second row '+JSON.stringify(slideBounds));
 assert.ok(Align.left>=Math.max(Layout.right,Show.right)&&Align.top<Show.top,'Align stands beside both rows '+JSON.stringify(slideBounds));
 for(const [name,g]of Object.entries(slideBounds.groups)){assert.equal(g.rule,'0px',name+' has no vertical rule');assert.ok(g.title.right<=g.fields.left&&g.title.top<g.fields.bottom,name+' title is inline');}
 // Separation from the content: a full-width rule and a gap of at least 12 px.
 const separation=await page.locator('#scene-slide .ll-outline-controls').evaluate(el=>{const cs=getComputedStyle(el),next=el.nextElementSibling;return {rule:cs.borderBottomWidth,style:cs.borderBottomStyle,width:Math.round(el.getBoundingClientRect().width),host:Math.round(el.parentElement.getBoundingClientRect().width),gap:next?Math.round(next.getBoundingClientRect().top-el.getBoundingClientRect().bottom):parseFloat(cs.marginBottom)};});
 assert.equal(separation.rule,'1px');assert.equal(separation.style,'solid');assert.ok(separation.gap>=12,JSON.stringify(separation));
 // Readable text and targets.
 const sizes=await page.locator('#scene-slide .ll-outline-controls').evaluate(el=>({text:Math.min(...[...el.querySelectorAll('[role=tab],legend,.ll-field-label,.ll-choice-value,.ll-choice button span:not(.ll-visually-hidden):not(.ll-state-mark)')].filter(n=>n.getClientRects().length&&n.textContent.trim()).map(n=>parseFloat(getComputedStyle(n).fontSize))),
  grid:[...el.querySelectorAll('.ll-align-grid>button,.ll-stretch button')].map(b=>{const r=b.getBoundingClientRect();return Math.min(r.width,r.height);}),
  header:[...el.querySelectorAll('.ll-topline .ll-choice button')].map(b=>Math.round(b.getBoundingClientRect().height))}));
 assert.ok(sizes.text>=12,JSON.stringify(sizes));assert.ok(sizes.grid.length&&sizes.grid.every(n=>n>=24),JSON.stringify(sizes));assert.ok(sizes.header.length&&sizes.header.every(n=>n===24),JSON.stringify(sizes));
 await page.locator('#scene-slide').screenshot({path:path.join(output,'slide-tab-980.png')});
 // In a narrow outline the Align column moves below the rows as a whole.
 await page.evaluate(()=>{document.getElementById('scene-slide').style.width='440px';});
 slideBounds=await slideTab();
 assert.ok(slideBounds.groups.Align.top>=slideBounds.groups.Show.bottom,'Align moves below '+JSON.stringify(slideBounds));
 assert.ok(await page.locator('#scene-slide .ll-outline-controls').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'nothing is clipped');
 assert.ok(await page.locator('#scene-slide .ll-ribbon').evaluate(el=>[...el.querySelectorAll('button:not([hidden])')].every(b=>Math.abs(b.getBoundingClientRect().top-el.getBoundingClientRect().top)<4)),'the tab bar stays on one line');
 await page.locator('#scene-slide').screenshot({path:path.join(output,'slide-tab-440.png')});
 await page.evaluate(()=>{document.getElementById('scene-slide').style.width='980px';});
 // Help covers neither the control, its field label, its group title nor the tab bar.
 const footer=page.locator('#scene-slide [data-ll-field=hide_footer] .ll-toggle');
 await footer.hover();await page.locator('.ll-help-popover.ll-help-name').waitFor();await page.locator('.ll-help-popover:not(.ll-help-name)').waitFor();
 const overlap=await page.evaluate(()=>{const help=document.querySelector('.ll-help-popover').getBoundingClientRect(),hit=n=>{const r=n.getBoundingClientRect();return !(help.right<=r.left||help.left>=r.right||help.bottom<=r.top||help.top>=r.bottom);};
  const field=document.querySelector('#scene-slide [data-ll-field=hide_footer]');return {field:hit(field),title:hit(field.closest('.ll-task-group').querySelector(':scope>legend')),tabs:hit(document.querySelector('#scene-slide .ll-ribbon'))};});
 assert.deepEqual(overlap,{field:false,title:false,tabs:false});await page.keyboard.press('Escape');await page.mouse.move(0,0);
 // A tab activated by the pointer shows no focus ring; the next key press brings it back.
 await page.locator('#scene-slide [data-ll-tab=more]').click();
 const ring=()=>page.evaluate(()=>{const a=document.activeElement;return {tab:a.dataset.llTab??null,visible:a.matches(':focus-visible')&&getComputedStyle(a).outlineStyle!=='none'};});
 assert.deepEqual(await ring(),{tab:'more',visible:false});
 await page.keyboard.press('ArrowLeft');assert.deepEqual(await ring(),{tab:'behavior',visible:true});
 // A stored retired value is disclosed read-only and stays stored.
 await page.evaluate(()=>{__ribbonScenes.slide[__ribbonProps.prop('position')['db/ident']]='left: 2em';__probeOutline.schedule(0);});
 const notice=page.locator('#scene-slide .ll-retired-notice');await notice.waitFor();
 assert.equal((await notice.locator('summary').innerText()).trim(),'1 retired value stored');await notice.locator('summary').click();
 assert.match(await notice.innerText(),/Custom block position: left: 2em/);assert.match(await notice.innerText(),/own property editor/);assert.equal(await notice.locator('button').count(),0);
 assert.equal(await page.evaluate(()=>__ribbonScenes.slide[__ribbonProps.prop('position')['db/ident']]),'left: 2em');
 assert.equal(await page.locator('#scene-slide [data-ll-field=position]').count(),0);
 await page.evaluate(()=>{delete __ribbonScenes.slide[__ribbonProps.prop('position')['db/ident']];__probeOutline.schedule(0);});await notice.waitFor({state:'detached'});
 // retire-image-text-fields: a stored image address is listed, not shown as the colour; only a chosen colour replaces it.
 const ident="__ribbonProps.prop('slide_background')['db/ident']",storedBackground=()=>page.evaluate(`__ribbonScenes.slide[${ident}]??null`);
 const hadBackground=await storedBackground();
 await page.evaluate(`__ribbonScenes.slide[${ident}]='../assets/hall.jpg';__probeOutline.schedule(0);`);await notice.waitFor();
 assert.equal((await notice.locator('summary').innerText()).trim(),'1 retired value stored');await notice.locator('summary').click();
 assert.match(await notice.innerText(),/Slide background: ..\/assets\/hall.jpg/);
 await page.locator('#scene-slide [data-ll-tab=appearance]').click();
 const backgroundInput=page.locator('#scene-slide [data-ll-field=slide_background] input');
 assert.equal(await backgroundInput.inputValue(),'');assert.match(await page.locator('#scene-slide [data-ll-field=slide_background]').innerText(),/Background color/);
 await backgroundInput.focus();await page.keyboard.press('Tab');assert.equal(await storedBackground(),'../assets/hall.jpg');
 await backgroundInput.fill('#20252b');await backgroundInput.press('Enter');await notice.waitFor({state:'detached'});
 assert.equal(await storedBackground(),'#20252b');assert.equal(await backgroundInput.inputValue(),'#20252b');
 await page.evaluate(`${JSON.stringify(hadBackground)}===null?delete __ribbonScenes.slide[${ident}]:__ribbonScenes.slide[${ident}]=${JSON.stringify(hadBackground)};__probeOutline.schedule(0);`);
 await page.locator('#scene-slide [data-ll-tab=behavior]').click();
 // Lecture tab: Outputs, Structure and Date in row 1, the title page in row 2.
 const pub=page.locator('#scene-publication');await page.evaluate(()=>{document.getElementById('scene-publication').style.width='920px';});
 await pub.locator('[data-ll-tab=tag]').click();
 assert.deepEqual(await pub.locator('.ll-control-grid').evaluate(el=>[...el.querySelectorAll('.ll-ribbon-row')].map(r=>[...r.querySelectorAll(':scope>.ll-task-group>legend')].map(l=>l.firstChild.textContent.trim()))),[['Outputs','Structure','Date'],['Title page']]);
 assert.deepEqual(await pub.locator('[data-ll-tab]').allInnerTexts(),['Lecture','Design','Document','Contents','Sources','Composition']);
 const outputs=pub.locator('[data-ll-field=outputs]');
 assert.deepEqual(await outputs.locator('[data-ll-option]').evaluateAll(b=>b.map(n=>n.dataset.llOption)),['presentation','document']);
 assert.equal(await outputs.locator('[data-ll-option=none]').count(),0);
 assert.deepEqual(await pub.locator('[data-ll-field=structure] [data-ll-option]').evaluateAll(b=>b.map(n=>n.querySelector('svg')?.dataset.llGlyph)),['structure-flat','structure-chapters']);
 assert.deepEqual(await pub.locator('[data-ll-field=date_mode] [role=radio]').allInnerTexts(),['Auto','Date','Text','None']);
 // A 60-character subtitle is visible in full at 900 px.
 const subtitle=pub.locator('[data-ll-field=subtitle] input');
 const shown=await subtitle.evaluate(el=>{const before=el.value;el.value='Wie Agenten, Werkzeuge und Menschen gemeinsam Software bauen';const r={fits:el.scrollWidth<=el.clientWidth+1,width:Math.round(el.getBoundingClientRect().width)};el.value=before;return r;});
 assert.ok(shown.fits,JSON.stringify(shown));
 await pub.screenshot({path:path.join(output,'publication-tab-900.png')});
 await outputs.locator('[data-ll-option=document]').click();
 await outputs.locator('[data-ll-option=presentation][aria-disabled=true]').waitFor();
 assert.match(await outputs.innerText(),/Presentation only/);
 await outputs.locator('[data-ll-option=document]').click();await outputs.locator('[data-ll-option=presentation]:not([aria-disabled])').waitFor();
 // A stored No outputs shows a notice; Reset removes the stored list.
 await page.evaluate(()=>{const {prop,choice}=__ribbonProps;__ribbonScenes.publication[prop('outputs')['db/ident']]=[choice('outputs','No outputs')];__probeOutline.schedule(0);});
 const noneNotice=outputs.locator('.ll-stored-notice');await noneNotice.waitFor();assert.match(await noneNotice.innerText(),/Stored: No outputs/);
 assert.equal(await outputs.locator('[aria-pressed=true]').count(),0);
 await noneNotice.getByRole('button',{name:'Reset Outputs to the default of both outputs'}).click();
 await page.waitForFunction(()=>{const v=__ribbonScenes.publication[__ribbonProps.prop('outputs')['db/ident']];return v==null||Array.isArray(v)&&!v.length;},null,{timeout:5000});
 await noneNotice.waitFor({state:'detached'});
 await pub.locator('[data-ll-tab=appearance]').click();
 assert.deepEqual(await pub.locator('.ll-control-grid .ll-task-group>legend').evaluateAll(l=>l.map(n=>n.firstChild.textContent.trim())).then(a=>a.slice(0,3)),['Design profile','Text','Transition']);
 assert.equal(await pub.locator('[data-ll-field=design_profile] .ll-delegated-field').innerText(),'Choose');
 await pub.screenshot({path:path.join(output,'publication-design-900.png')});
 // In forced colours the text toggle's state mark still tells off, unknown and on apart without colour.
 await page.emulateMedia({forcedColors:'active'});
 const animate=pub.locator('[data-ll-field=auto_animate] .ll-toggle');
 const mark=()=>animate.evaluate(b=>{const m=b.querySelector('.ll-state-mark'),cs=getComputedStyle(m);return {state:b.dataset.llState,border:cs.borderTopStyle,filled:cs.backgroundColor!=='rgba(0, 0, 0, 0)'&&cs.backgroundColor!=='transparent',check:getComputedStyle(m,'::after').content!=='none'};});
 const before=await mark();await animate.click();await pub.locator('[data-ll-field=auto_animate] .ll-toggle[data-ll-state$=-on]').waitFor();const on=await mark();
 assert.deepEqual({filled:on.filled,check:on.check},{filled:true,check:true},JSON.stringify(on));
 assert.ok(before.filled===false&&before.check===false,JSON.stringify(before));
 await animate.click();await pub.locator('[data-ll-field=auto_animate] .ll-toggle:not([data-ll-state$=-on])').waitFor();
 await page.emulateMedia({forcedColors:'none'});
 await pub.locator('[data-ll-tab=tag]').click();
 await page.locator('#scene-slide [data-ll-tab=appearance]').click();
 const opacity=page.locator('#scene-slide [data-ll-field=background_opacity] input');
 assert.match(await opacity.evaluate(el=>el.getAttribute('aria-describedby').split(/\s+/).map(id=>document.getElementById(id)?.textContent).join(' ')),/0 to 1.*inclusive/);
 assert.match(await page.locator('#scene-slide [data-ll-field=slide_background] input').evaluate(el=>el.getAttribute('aria-describedby').split(/\s+/).map(id=>document.getElementById(id)?.textContent).join(' ')),/#e9c46a.*ll.Slide.Background/);
 await page.locator('#scene-slide [data-ll-field=background_opacity] .ll-field-label').hover();
 await page.locator('.ll-help-popover').waitFor();assert.match(await page.locator('.ll-help-popover').innerText(),/0.35 for 35%.*0 to 1/s);await page.keyboard.press('Escape');
 await page.locator('#scene-slide [data-ll-tab=more]').click();
 const perSlide=page.locator('#scene-slide [data-ll-field=slide_bibliography] .ll-toggle');
 // Native schema names remain accessible even when the visual label is shorter.
 assert.equal(await perSlide.getAttribute('aria-pressed'),'mixed');await perSlide.click();await page.locator('#scene-slide [data-ll-field=slide_bibliography_style] [role=radiogroup]').waitFor();
 assert.equal(await page.locator('#scene-slide [data-ll-field=slide_bibliography] .ll-toggle').getAttribute('data-ll-state'),'local-on');
 assert.equal(await page.locator('#scene-slide [data-ll-field=slide_bibliography_style]').evaluate(el=>!!el.closest('details')),false);
 assert.equal(await page.locator('#scene-slide [data-ll-field=slide_bibliography_style] option[value=default]').textContent(),'Standard');
 await page.locator('#scene-slide').screenshot({path:path.join(output,'slide-sources.png')});
 // Fit is measured at the editor itself, not inferred from the browser viewport.
 await page.locator('#scene-block [data-ll-tab=appearance]').click();
 for(const width of [960,720,480,320]){
  await page.evaluate(width=>{document.getElementById('scene-block').style.width=(width+20)+'px';},width);
  const bounds=await page.locator('#scene-block .ll-outline-controls').evaluate(el=>({width:el.clientWidth,scroll:el.scrollWidth,ys:[...el.querySelectorAll('[data-ll-field$="view"] .ll-choice,[data-ll-field$="tone"] .ll-choice')].map(c=>Math.round(c.getBoundingClientRect().top))}));
  assert.ok(bounds.scroll<=bounds.width+1,JSON.stringify({width,bounds}));if(width===960)assert.equal(new Set(bounds.ys).size,1,JSON.stringify(bounds));
  await page.locator('#scene-block').screenshot({path:path.join(output,'design-'+width+'.png')});
 }
 await page.evaluate(()=>{document.getElementById('scene-block').style.width='980px';});
 for(const [id,tab]of [['slide','slide'],['table','tag'],['image','image'],['video','video'],['diagram','diagram'],['chapter','contents'],['contents','contents'],['profile','theme'],['profile','composition'],['source','identifiers']]){
  await page.locator('#scene-'+id+' [data-ll-tab='+tab+']').click();await page.locator('#scene-'+id).screenshot({path:path.join(output,id+'-'+tab+'.png')});
 }
 const chapterStartField=page.locator('#scene-chapter [data-ll-field=chapter_start_mode]'),chapterStart=chapterStartField.locator('select');
 await choose(chapterStartField,'off');
 await page.waitForFunction(()=>document.querySelector('#scene-chapter [data-ll-field=chapter_start_mode]')?.dataset.llValueState==='set');
 assert.equal(await chapterStart.inputValue(),'off');
 await choose(chapterStartField,'');
 await page.waitForFunction(()=>document.querySelector('#scene-chapter [data-ll-field=chapter_start_mode]')?.dataset.llValueState==='unset');
 assert.equal(await chapterStart.inputValue(),'');
 const placedMode=page.locator('#scene-contents [data-ll-field=presentation_contents_mode]');
 const placedLayout=page.locator('#scene-contents [data-ll-field=presentation_contents_layout] select');
 await choose(placedMode,'both');
 await choose(page.locator('#scene-contents [data-ll-field=presentation_contents_layout]'),'stacked');
 await choose(placedMode,'roadmap');
 await placedLayout.waitFor({state:'detached'});
 await choose(placedMode,'both');
 assert.equal(await placedLayout.inputValue(),'stacked');
 await page.evaluate(()=>{const state=[...__probeOutline.states.values()].find(s=>s.uuid===__ribbonScenes.block['block/uuid']);__probeOutline.inv.properties.get('view')['block/title']='A deliberately long custom appearance label that must remain readable inside a narrow nested outline';document.getElementById('scene-block').style.width='340px';state.activeTab='appearance';__probeOutline.render(state,__probeOutline.inv);});
 assert.ok(await page.locator('#scene-block .ll-outline-controls').evaluate(el=>el.scrollWidth<=el.clientWidth+1));await page.locator('#scene-block').screenshot({path:path.join(output,'long-custom-label.png')});
 await page.evaluate(()=>{document.getElementById('scene-block').style.width='980px';});
 await page.emulateMedia({colorScheme:'dark'});await page.evaluate(()=>{document.documentElement.dataset.theme='dark';document.getElementById('scene-block').style.cssText+=';--ls-primary-text-color:#e3e9ee;--ls-secondary-text-color:#bdcbd4;--ls-primary-background-color:#182027;--ls-border-color:#52616a;background:#182027;color:#e3e9ee';});await page.locator('#scene-block').screenshot({path:path.join(output,'design-dark.png')});
 await page.emulateMedia({forcedColors:'active'});await page.locator('#scene-block [data-ll-tab=appearance]').focus();await page.locator('#scene-block').screenshot({path:path.join(output,'design-forced-colors.png')});await page.emulateMedia({forcedColors:'none'});
 await page.evaluate(()=>{document.body.style.zoom='2';document.getElementById('scene-block').style.width='480px';});assert.ok(await page.locator('#scene-block .ll-outline-controls').evaluate(el=>el.scrollWidth<=el.clientWidth+1));await page.locator('#scene-block').screenshot({path:path.join(output,'design-zoom.png')});
 await page.evaluate(()=>{
  document.body.style.zoom='1';
  for(const host of document.querySelectorAll('body>section.ls-block'))host.hidden=true;
  document.getElementById('app').hidden=false;
  logseq.Editor.getSelectedBlocks=async()=>[__ribbonScenes.publication];
 });
 await page.setViewportSize({width:360,height:800});
 await page.evaluate(()=>__fixture.registrations.commands.get('lecturer-inspect')());await page.locator('#inspector.active').waitFor();await page.locator('#refresh-selection').click();
 const inspector=page.locator('#property-editor');
 // At 360 px the tab bar stays on one line; tabs that do not fit are reached through More tabs.
 // A rebuilt tab bar shows every tab until its ResizeObserver moves the ones that do not fit
 // into More tabs; wait for that frame before asking whether a tab is visible.
 const openTab=async(root,key)=>{await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  const tab=root.locator(`[data-ll-tab=${key}]`);if(await tab.isVisible())return tab.click();
  await root.locator('.ll-tab-overflow').click();await page.locator('.ll-explicit-menu [role=menuitem]',{hasText:await tab.textContent()}).click();};
 assert.ok(await inspector.locator('.ll-ribbon').evaluate(el=>{const tabs=[...el.querySelectorAll('button:not([hidden])')];return tabs.every(b=>Math.abs(b.getBoundingClientRect().top-tabs[0].getBoundingClientRect().top)<2)&&el.querySelector('.ll-tab-overflow:not([hidden])');}),'one line with an overflow control');
 await openTab(inspector,'document');
 assert.equal(await inspector.locator('[data-ll-tab=document]').getAttribute('aria-selected'),'true');
 assert.equal(await inspector.locator('#field-document_heading_numbering').inputValue(),'sections');
 assert.ok(await inspector.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
 await inspector.screenshot({path:path.join(output,'publication-document-inspector.png')});
 await openTab(inspector,'contents');
 await choose(inspector.locator('[data-ll-field=chapter_start_mode]'),'both');
 await choose(inspector.locator('[data-ll-field=chapter_start_layout]'),'stacked');
 await inspector.getByRole('button',{name:'Save changes',exact:true}).click();
 await page.waitForFunction(()=>{
  const {prop,choice}=__ribbonProps,row=__ribbonScenes.publication;
  return row[prop('chapter_start_mode')['db/ident']]===choice('chapter_start_mode','Both')
   && row[prop('chapter_start_layout')['db/ident']]===choice('chapter_start_layout','Stacked');
 });
 await openTab(inspector,'document');
 assert.equal(await inspector.locator('#field-document_heading_numbering').inputValue(),'sections');
 await openTab(inspector,'contents');
 assert.equal(await inspector.locator('#field-chapter_start_mode').inputValue(),'both');
 assert.equal(await inspector.locator('#field-chapter_start_layout').inputValue(),'stacked');
 assert.ok(await inspector.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
 await inspector.screenshot({path:path.join(output,'publication-contents-inspector.png')});
 await openTab(inspector,'composition');
 const apps=inspector.locator('[data-ll-field=apps]');
 await apps.evaluate(el=>{const detail=el.closest('details');if(detail)detail.open=true;});
 await apps.getByRole('button',{name:'Use an empty list',exact:true}).click();
 await apps.getByRole('button',{name:'Save',exact:true}).click();
 await page.waitForFunction(()=>__ribbonScenes.publication[__ribbonProps.prop('apps')['db/ident']]==='[]');
 await apps.evaluate(el=>{const detail=el.closest('details');if(detail)detail.open=true;});
 await apps.getByRole('textbox').fill('ann-demonstrator');
 await apps.getByRole('textbox').press('Enter');
 await apps.getByRole('button',{name:'Save',exact:true}).click();
 await page.waitForFunction(()=>__ribbonScenes.publication[__ribbonProps.prop('apps')['db/ident']]==='["ann-demonstrator"]');
 const inspectorAppId=inspector.locator('#field-app_component_app_id');
 await page.evaluate(()=>{logseq.Editor.getSelectedBlocks=async()=>[__ribbonScenes.component];});
 await page.locator('#refresh-selection').click();
 await inspectorAppId.waitFor({state:'attached'});
 assert.deepEqual(await inspectorAppId.evaluate(el=>[...el.list.options].map(o=>o.value)),['ann-demonstrator']);
 await page.evaluate(()=>{logseq.Editor.getSelectedBlocks=async()=>[__ribbonScenes.publication];});
 await page.locator('#refresh-selection').click();
 await openTab(inspector,'composition');
 await apps.evaluate(el=>{const detail=el.closest('details');if(detail)detail.open=true;});
 await apps.getByRole('button',{name:'Remove ann-demonstrator',exact:true}).click();
 await apps.getByRole('button',{name:'Save',exact:true}).click();
 await page.waitForFunction(()=>__ribbonScenes.publication[__ribbonProps.prop('apps')['db/ident']]==='[]');
 await page.evaluate(()=>{logseq.Editor.getSelectedBlocks=async()=>[__ribbonScenes.component];});
 await page.locator('#refresh-selection').click();
 await inspectorAppId.waitFor({state:'attached'});
 assert.equal(await inspectorAppId.getAttribute('list'),null);
 await checkAppTitle(inspector,'Slide architecture','slide-architecture');
 assert.match(await inspector.locator('.ll-document-fallback').innerText(),/Document fallback\s+.*Document only.*Always/);
 assert.equal(await inspector.locator('#field-app_component_id').inputValue(),'slide-architecture');
 await inspectorAppId.evaluate(el=>{const detail=el.closest('details');if(detail)detail.open=true;});
 await inspectorAppId.fill('typed-preset-app');
 await inspector.locator('[data-ll-field=app_component_app_id]').getByRole('button',{name:'Save',exact:true}).click();
 await page.waitForFunction(()=>__ribbonScenes.component[__ribbonProps.prop('app_component_app_id')['db/ident']]==='typed-preset-app');
 await page.evaluate(()=>{logseq.Editor.getSelectedBlocks=async()=>[__ribbonScenes.publication];});
 await page.locator('#refresh-selection').click();
 await openTab(inspector,'composition');
 await apps.evaluate(el=>{const detail=el.closest('details');if(detail)detail.open=true;});
 await apps.getByRole('button',{name:'Inherit',exact:true}).click();
 await apps.getByRole('button',{name:'Save',exact:true}).click();
 await page.waitForFunction(()=>__ribbonScenes.publication[__ribbonProps.prop('apps')['db/ident']]==null);
 await page.evaluate(()=>{logseq.Editor.getSelectedBlocks=async()=>[__ribbonScenes.component];});
 await page.locator('#refresh-selection').click();
 await inspectorAppId.waitFor({state:'attached'});
 assert.deepEqual(await inspectorAppId.evaluate(el=>[...el.list.options].map(o=>o.value)),['llm-explainer']);
 await inspector.screenshot({path:path.join(output,'app-component-inspector.png')});
 await page.evaluate(id=>{__ribbonScenes.component[__ribbonProps.prop('app_component_id')['db/ident']]=id;},longComponentId);
 await page.locator('#refresh-selection').click();
 await checkAppTitle(inspector,'Slide interactive transformer architecture with embeddings and attention heads',longComponentId,true);
 assert.equal(await inspector.locator('#field-app_component_id').inputValue(),longComponentId);
 await inspector.screenshot({path:path.join(output,'app-component-inspector-narrow.png')});
 await page.evaluate(()=>{
  const block=[...__fixture.memory.entities.values()].find(e=>e.kind==='tag'&&e['block/title']==='ll.Block');
  __ribbonScenes.component['block/tags']=[block['db/id']];
  __probeOutline.schedule(0);
 });
 await component.locator('.ll-document-fallback').waitFor({state:'detached'});
 assert.deepEqual(errors,[]);console.log('PASS: ribbon layout, ordered artifact lists, App ID suggestions, readable headings and Document fallback in both editors (compiled SDK fixture)');
}finally{await browser.close();}
