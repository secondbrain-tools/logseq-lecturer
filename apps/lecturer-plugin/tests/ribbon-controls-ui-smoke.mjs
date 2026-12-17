/** Control forms and linked settings in the compiled outline editor (SDK fixture, simulated host).
 * streamline-content-ribbons: toggles, explicit fallback values, alignment grid, gallery,
 * Linear in document, presentation-only layouts, Set per output, Join and linked Bullets. */
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const parts=await Promise.all(['src/sha1.js','src/conditions.js','src/model.js','tests/mock-gateway.js','tests/browser-fixture.js'].map(async name=>(await fs.readFile(path.join(root,name),'utf8')).replace(/^import .*?;\n/gm,'').replace(/^export /gm,'')));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1200,height:900}});page.setDefaultTimeout(30000);
const errors=[];page.on('pageerror',e=>errors.push(String(e)));
const output=path.join(root,'output/playwright/ribbon-controls');await fs.mkdir(output,{recursive:true});
const pass=s=>console.log('PASS: '+s);
try{
  await page.setContent('<!doctype html><html><head></head><body style="font:13px system-ui;margin:20px"></body></html>');
  await page.evaluate(()=>{if(!crypto.randomUUID)crypto.randomUUID=()=>{const a=crypto.getRandomValues(new Uint8Array(16));a[6]=(a[6]&15)|64;a[8]=(a[8]&63)|128;const s=[...a].map(x=>x.toString(16).padStart(2,'0')).join('');return s.slice(0,8)+'-'+s.slice(8,12)+'-'+s.slice(12,16)+'-'+s.slice(16,20)+'-'+s.slice(20);};window.__fixtureOptions={settings:{outlineMode:'edit',nativeAuthoring:false,enableStyles:false}};});
  await page.addScriptTag({content:'(()=>{'+parts.join('\n')+'})();'});
  await page.evaluate(()=>{const original=logseq.provideStyle;logseq.provideStyle=s=>{original(s);let style=document.getElementById('fixture-'+s.key);if(!style){style=document.createElement('style');style.id='fixture-'+s.key;document.head.append(style);}style.textContent=s.style;};});
  await page.addScriptTag({content:(await fs.readFile(path.join(root,'dist/index.js'),'utf8')).replace('outline.start();','globalThis.__probeOutline=outline;outline.start();')});
  await page.waitForFunction(()=>document.getElementById('report').textContent.includes('Ready.'));
  await page.locator('#setup-status button[data-action=review]:visible').click();await page.locator('#confirm-install').click();
  await page.waitForFunction(()=>document.getElementById('report').textContent.includes('Installation complete.'));
  await page.evaluate(()=>{
    document.getElementById('app').hidden=true;
    const g=__fixture.memory,all=()=>[...g.entities.values()],tag=k=>all().find(e=>e.kind==='tag'&&e['block/title']==='ll.'+k);
    const pub=g.insert({'block/title':'Controls publication','block/tags':[tag('Lecture')['db/id']]});
    const profile=g.insert({'block/title':'Controls profile','block/tags':[tag('DesignProfile')['db/id']]});
    window.__nodes={pub,profile,slide:g.insert({'block/title':'Controls slide','block/tags':[tag('Slide')['db/id']],'block/parent':pub['db/id'],'block/order':'a'})};
    __nodes.block=g.insert({'block/title':'Controls block','block/tags':[tag('Block')['db/id']],'block/parent':__nodes.slide['db/id']});
    for(const [id,node]of Object.entries(__nodes)){const host=document.createElement('section');host.id='host-'+id;host.className='ls-block';host.setAttribute('blockid',node['block/uuid']);host.style.cssText='margin:16px 0;padding:10px;border:1px solid #ccd4da';host.innerHTML='<div class="block-content-wrapper">'+node['block/title']+'</div><div class="ls-properties-area"></div>';document.body.append(host);}
    // Stored values as the editor decodes them, keyed by field.
    window.__stored=(id,key)=>{const state=[...__probeOutline.states.values()].find(s=>s.uuid===__nodes[id]['block/uuid']);return state?.model.storedValues?.[key]??null;};
    window.__writes=()=>__fixture.memory.writes.length;
  });
  const slide=page.locator('#host-slide'),block=page.locator('#host-block');
  const stored=(id,key)=>page.evaluate(([id,key])=>__stored(id,key),[id,key]);
  const until=(id,key,value)=>page.waitForFunction(([id,key,value])=>JSON.stringify(__stored(id,key))===JSON.stringify(value),[id,key,value]);
  await slide.locator('[data-ll-tab=slide][aria-selected=true]').waitFor();
  await page.waitForFunction(()=>!__probeOutline.timer&&!__probeOutline.activeRefreshes);

  // Toggle: activation stores the opposite of the fallback, a second activation removes it.
  const footer=slide.locator('[data-ll-field=hide_footer] .ll-toggle');
  assert.equal(await footer.getAttribute('aria-pressed'),'true');assert.equal(await footer.getAttribute('data-ll-state'),'fallback-on');
  await footer.click();await until('slide','hide_footer',true);
  await page.waitForFunction(()=>document.querySelector('#host-slide [data-ll-field=hide_footer] .ll-toggle')?.dataset.llState==='local-off');
  assert.equal(await footer.getAttribute('aria-pressed'),'false');
  await footer.click();await until('slide','hide_footer',null);
  await page.waitForFunction(()=>document.querySelector('#host-slide [data-ll-field=hide_footer] .ll-toggle')?.dataset.llState==='fallback-on');
  pass('a toggle stores the opposite of its fallback and the second activation removes the local value');

  // Explicit fallback through the keyboard menu, then Reset.
  await footer.focus();await page.keyboard.press('Shift+F10');
  const items=page.locator('.ll-explicit-menu [role=menuitem]');assert.equal(await items.count(),2);
  await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');await until('slide','hide_footer',false);
  await page.waitForFunction(()=>document.querySelector('#host-slide [data-ll-field=hide_footer] .ll-toggle')?.dataset.llState==='local-on');
  const styles=await footer.evaluate(el=>{const s=getComputedStyle(el);return {border:s.borderTopWidth+' '+s.borderTopStyle,weight:s.fontWeight};});
  const fallbackStyles=await slide.locator('[data-ll-field=hide_header] .ll-toggle').evaluate(el=>{const s=getComputedStyle(el);return {border:s.borderTopWidth+' '+s.borderTopStyle,weight:s.fontWeight};});
  assert.notDeepEqual(styles,fallbackStyles,'a local Yes differs from the neutral fallback by border or weight');
  await footer.focus();await page.keyboard.press('Shift+F10');assert.equal(await items.count(),3);
  await page.getByRole('menuitem',{name:'Reset to default',exact:true}).click();await until('slide','hide_footer',null);
  pass('the explicit route stores the fallback value by keyboard, shows it distinctly, and Reset removes it');

  // Alignment grid: one activation stores both axes; arrows move focus without writing.
  const grid=slide.locator('[data-ll-field=halign] .ll-align-grid');
  assert.equal(await slide.locator('[data-ll-field=valign]').isHidden(),true);
  const before=await page.evaluate(()=>__writes());
  await grid.locator('[role=radio][tabindex="0"]').focus();await page.keyboard.press('ArrowDown');await page.keyboard.press('ArrowRight');
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.llOption),'right-bottom');
  assert.equal(await page.evaluate(()=>__writes()),before,'arrow keys write nothing');
  await grid.locator('[data-ll-option=center-center]').click();
  await until('slide','halign','center');await until('slide','valign','center');
  await grid.locator('[data-ll-option=center-center]').click();
  await until('slide','halign',null);await until('slide','valign',null);
  pass('the alignment grid stores and removes both axes with one activation; arrow keys only move focus');

  // Gallery and Linear in document.
  const gallery=slide.locator('[data-ll-field=layout_common] [role=radiogroup]');
  await gallery.locator('[data-ll-option=columns]').click();await until('slide','layout_common','columns');
  await page.waitForFunction(()=>/Columns/.test(document.querySelector('#host-slide [data-ll-field=layout_common] .ll-field-label')?.textContent));
  assert.equal(await stored('slide','slide_layout'),null);assert.equal(await stored('slide','document_layout'),null);
  assert.equal(await slide.locator('.ll-task-group:has([data-ll-field=layout_common])>legend .ll-output-mark').count(),0);
  const linear=slide.locator('[data-ll-field=document_layout] .ll-toggle');
  await linear.click();await until('slide','document_layout','flow');
  assert.equal(await slide.locator('[data-ll-field=layout_common] [role=radiogroup]').count(),1,'Layout stays one control');
  assert.equal(await slide.locator('[data-ll-link=split]').count()>0,true);
  await slide.locator('[data-ll-field=document_layout] .ll-toggle').click();await until('slide','document_layout',null);
  pass('one gallery activation stores the shared layout with its word; Linear in document stores and removes document Flow without splitting');

  // A presentation-only layout stays linked: the gallery shows it and the document is fixed to linear.
  await slide.locator('[data-ll-field=layout_common] [data-ll-option=rows]').click();
  await until('slide','slide_layout','rows');assert.equal(await stored('slide','layout_common'),null);
  await page.waitForFunction(()=>document.querySelector('#host-slide [data-ll-field=layout_common] [data-ll-option=rows]')?.getAttribute('aria-checked')==='true');
  assert.equal(await slide.locator('[data-ll-field=slide_layout]:visible').count(),0,'Layout stays one control');
  assert.equal(await slide.locator('.ll-task-group:has([data-ll-field=layout_common]) [data-ll-link=join]').count(),0,'no Join while linked');
  const fixed=slide.locator('[data-ll-field=document_layout] .ll-toggle');
  assert.equal(await fixed.getAttribute('aria-pressed'),'true');assert.equal(await fixed.getAttribute('aria-disabled'),'true');
  assert.match(await fixed.getAttribute('aria-description'),/Always linear in the document/);
  const writesBefore=await page.evaluate(()=>__writes());await fixed.dispatchEvent('click');await fixed.focus();await page.keyboard.press('Shift+F10');
  await page.waitForTimeout(300);assert.equal(await page.evaluate(()=>__writes()),writesBefore,'the fixed toggle writes nothing');
  assert.equal(await page.locator('.ll-explicit-menu').count(),0);
  await slide.screenshot({path:path.join(output,'slide-layout-presentation-only.png')});
  await slide.locator('[data-ll-field=layout_common] [data-ll-option=columns]').click();
  await until('slide','layout_common','columns');await until('slide','slide_layout',null);
  await slide.locator('[data-ll-field=layout_common] [data-ll-option=columns]').click();await until('slide','layout_common',null);
  pass('Rows is written for the presentation only and stays linked; Linear in document is fixed on; choosing Columns replaces it');

  // View: Set per output stores nothing; a document value splits; Join without a presentation value removes it.
  await block.locator('[data-ll-tab=appearance]').click();
  await block.locator('[data-ll-field=view] [data-ll-option=card]').click();await until('block','view','card');
  const tones=block.locator('[data-ll-field=tone] [role=radio]');
  assert.equal(await tones.locator('svg').count(),13);
  assert.deepEqual(await tones.evaluateAll(items=>items.map(b=>b.dataset.llOption)),
    'neutral info success warning danger important tip question exercise solution definition example summary'.split(' '));
  assert.equal(await tones.evaluateAll(items=>new Set(items.map(b=>b.offsetTop)).size),2);
  await tones.nth(6).focus();
  await page.keyboard.press('ArrowDown');
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.llOption),'summary');
  await page.keyboard.press('ArrowUp');
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.llOption),'important');
  await tones.nth(8).click();await until('block','tone','exercise');
  assert.equal(await stored('block','view'),'card');
  await tones.nth(8).click();await until('block','tone',null);
  pass('two rows of icons navigate by column and toggle Exercise independently of Card');
  const writes=await page.evaluate(()=>__writes());
  assert.deepEqual(await block.locator('[data-ll-link=split]').evaluateAll(els=>els.map(e=>e.getAttribute('aria-label'))),['Set View per output','Set Tone per output','Set Bullets per output']);
  await block.locator('[data-ll-link=split][data-ll-setting=View]').click();
  await block.locator('[data-ll-field=document_view]').waitFor();
  assert.equal(await page.evaluate(()=>__writes()),writes,'Set per output writes nothing');
  assert.equal(await block.locator('[data-ll-field=document_view] .ll-field-label > .ll-output-mark').getAttribute('aria-label'),'Document');
  await block.locator('[data-ll-field=document_view] [data-ll-option=callout]').click();await until('block','document_view','callout');
  assert.equal(await stored('block','view'),'card');
  const viewJoin=block.locator('[data-ll-link=join][data-ll-setting=View]');
  assert.match(await viewJoin.getAttribute('aria-label'),/Join: use Card for both outputs/);
  await viewJoin.click();await until('block','document_view',null);assert.equal(await stored('block','view'),'card');
  await block.locator('[data-ll-field=view] [role=radiogroup]').waitFor();
  pass('Set per output reveals per-output controls without a write; Join without a presentation value removes the document value');

  // Bullets: one toggle writes both output fields.
  const bullets=block.locator('[data-ll-field=presentation_bullets] .ll-toggle');
  await bullets.waitFor();assert.equal(await bullets.locator('.ll-visually-hidden').innerText(),'Bullets');
  await bullets.click();
  await page.waitForFunction(()=>__stored('block','presentation_bullets')!=null&&JSON.stringify(__stored('block','presentation_bullets'))===JSON.stringify(__stored('block','document_bullets')));
  assert.equal(await block.locator('[data-ll-field=document_bullets]').count(),0,'Bullets stays one control');
  pass('the linked Bullets toggle writes the same value to both output fields and stays one control');

  // A placement stored on one axis is shown on that axis and written by nobody.
  await page.evaluate(()=>{const g=__fixture.memory,all=[...g.entities.values()],prop=k=>all.find(e=>e.apiKey==='logseq_lecturer_'+k),choice=(k,label)=>all.find(e=>e.kind==='choice'&&e['block/parent']===prop(k)['db/id']&&e['block/title']===label)['db/id'];
    __nodes.slide[prop('valign')['db/ident']]=choice('valign','Bottom');window.__choiceId=choice;window.__propOf=prop;__probeOutline.schedule(0);});
  await until('slide','valign','bottom');await slide.locator('[data-ll-tab=slide]').click();
  const axisWrites=await page.evaluate(()=>__writes());
  await page.waitForFunction(()=>[...document.querySelectorAll('#host-slide .ll-align-grid [data-ll-axis]')].length===3);
  assert.deepEqual(await slide.locator('.ll-align-grid [data-ll-axis]').evaluateAll(els=>els.map(e=>e.dataset.llOption+':'+e.dataset.llAxis)),['left-bottom:y','center-bottom:y','right-bottom:y']);
  await slide.locator('[data-ll-tab=appearance]').click();await slide.locator('[data-ll-tab=slide]').click();
  assert.equal(await page.evaluate(()=>__writes()),axisWrites,'opening and navigating write nothing');
  pass('a placement stored on one axis marks only that row and is preserved without a write');

  // A failed second write of a grid activation is reported as a partial batch.
  await page.evaluate(()=>{const original=logseq.Editor.upsertBlockProperty;let calls=0;window.__restoreWrite=()=>{logseq.Editor.upsertBlockProperty=original;};
    logseq.Editor.upsertBlockProperty=async(...args)=>{if(String(args[1]).includes('valign')&&++calls===1)throw new Error('Simulated second write failure');return original(...args);};});
  await slide.locator('.ll-align-grid [data-ll-option=left-top]').click();
  await page.waitForFunction(()=>/1 of 2 changes saved/.test(document.querySelector('#host-slide .ll-status')?.textContent??''));
  assert.match(await slide.locator('.ll-status').innerText(),/Simulated second write failure/);
  await until('slide','halign','left');assert.equal(await stored('slide','valign'),'bottom');
  await page.evaluate(()=>__restoreWrite());
  // Left and Bottom are now both stored, so activating that position removes both.
  await slide.locator('.ll-align-grid [data-ll-option=left-bottom]').click();await until('slide','halign',null);await until('slide','valign',null);
  pass('a failed second write reports a partial batch and keeps the first verified write');

  // Field search reveals the per-output controls of a linked setting and writes nothing.
  await block.locator('[data-ll-tab=appearance]').click();
  const searchWrites=await page.evaluate(()=>__writes());
  await block.locator('.ll-add-property').click();await page.locator('.ll-property-picker input').fill('document_tone');
  await page.locator('[data-ll-add-field=document_tone]').click();
  await block.locator('[data-ll-field=document_tone] [role=radiogroup]').waitFor();
  assert.equal(await page.evaluate(()=>document.activeElement?.closest('[data-ll-field]')?.dataset.llField),'document_tone');
  assert.equal(await page.evaluate(()=>__writes()),searchWrites,'search writes nothing');
  pass('field search reveals the per-output Tone controls, focuses the document control and writes nothing');

  // Help on a control: long press opens help without a write and without graph queries; a brief tap changes the value.
  const lineToggle=slide.locator('[data-ll-field=hide_title] .ll-toggle');await slide.locator('[data-ll-tab=slide]').click();
  // Count only queries during the press: wait until refreshes scheduled by earlier steps have finished.
  await page.waitForFunction(()=>!__probeOutline.timer&&!__probeOutline.activeRefreshes);
  await page.evaluate(()=>{window.__helpQueries=0;const q=logseq.DB.datascriptQuery;window.__restoreQuery=()=>{logseq.DB.datascriptQuery=q;};logseq.DB.datascriptQuery=(...a)=>{__helpQueries++;return q(...a);};});
  const pressWrites=await page.evaluate(()=>__writes());
  const press=async(hold)=>lineToggle.evaluate(async(el,hold)=>{const r=el.getBoundingClientRect(),o={pointerType:'touch',bubbles:true,cancelable:true,clientX:r.left+5,clientY:r.top+5,isPrimary:true};
    el.dispatchEvent(new PointerEvent('pointerdown',o));await new Promise(f=>setTimeout(f,hold));el.dispatchEvent(new PointerEvent('pointerup',o));el.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));},hold);
  await press(700);await page.getByRole('tooltip').waitFor();assert.match(await page.getByRole('tooltip').innerText(),/title/i);
  await page.waitForTimeout(300);assert.equal(await page.evaluate(()=>__writes()),pressWrites,'a long press stores nothing');
  assert.equal(await page.evaluate(()=>__helpQueries),0,'help performs no graph query');
  await page.keyboard.press('Escape');await page.evaluate(()=>__restoreQuery());
  await press(40);await until('slide','hide_title',true);
  await slide.locator('[data-ll-field=hide_title] .ll-toggle').click();await until('slide','hide_title',null);
  pass('a long press opens help without a write or graph query; a brief tap changes the value');

  // add-date-format-setting: Date format lists today's date in each format; picking stores the key, Default removes it.
  const publication=page.locator('#host-pub');
  await publication.locator('[data-ll-tab=tag]').click();
  const dateFormat=publication.locator('[data-ll-field=date_format] select');
  const today=new Date(),pad=n=>String(n).padStart(2,'0');
  const labels=await dateFormat.locator('option').allTextContents();
  assert.equal(labels[0],'Default');
  assert.ok(labels.includes(`${pad(today.getDate())}.${pad(today.getMonth()+1)}.${today.getFullYear()}`),labels.join(' | '));
  assert.equal(labels.length,7);
  assert.equal(await stored('pub','date_format'),null,'showing the control stores nothing');
  await dateFormat.selectOption('long-en');await until('pub','date_format','long-en');
  await dateFormat.selectOption('');await until('pub','date_format',null);
  pass('Date format shows examples of today, stores the chosen key and removes it on Default');

  // fill-slide-footer-from-publication: footer texts are stored as typed and cleared to the default.
  await publication.locator('[data-ll-tab=appearance]').click();
  const left=publication.locator('[data-ll-field=footer_left] input');
  assert.equal(await left.getAttribute('placeholder'),'Template default');
  await left.fill('{author}');await left.press('Tab');await until('pub','footer_left','{author}');
  assert.equal(await stored('pub','footer_center'),null);assert.equal(await stored('pub','footer_right'),null);
  await left.fill('');await left.press('Tab');await until('pub','footer_left',null);
  const profileHost=page.locator('#host-profile');
  await profileHost.locator('[data-ll-tab=appearance]').click();
  const profileLeft=profileHost.locator('[data-ll-field=footer_left] input');
  await profileLeft.fill('Institute of Signal Processing');await profileLeft.press('Tab');
  await until('profile','footer_left','Institute of Signal Processing');
  assert.equal(await stored('pub','footer_left'),null,'the Lecture gets no stored value');
  await left.fill('{author}');await left.press('Tab');await until('pub','footer_left','{author}');
  await left.fill('');await left.press('Tab');await until('pub','footer_left',null);
  assert.equal(await left.getAttribute('placeholder'),'Template default');
  assert.equal(await stored('profile','footer_left'),'Institute of Signal Processing','clearing the Lecture leaves the profile unchanged');
  pass('footer texts are stored as typed on a Lecture or a Design profile, and clearing removes the value');

  // add-inverse-slide-variant: Variant on a Slide, as a default on a Design profile, and for Chapter-start Slides.
  const pick=(host,key,option)=>page.locator(`#host-${host} [data-ll-field=${key}] [data-ll-option=${option}]`);
  await slide.locator('[data-ll-tab=appearance]').click();
  assert.deepEqual(await slide.locator('[data-ll-field=slide_variant] [data-ll-option]').evaluateAll(list=>list.map(e=>e.dataset.llOption)),['standard','inverse']);
  assert.equal(await stored('slide','slide_variant'),null,'showing the control stores nothing');
  await page.evaluate(()=>{__nodes.slide[__propOf('slide_type')['db/ident']]=__choiceId('slide_type','Title');
    __nodes.slide[__propOf('title_slide_style')['db/ident']]=__choiceId('title_slide_style','Banner');__probeOutline.schedule(0);});
  await until('slide','title_slide_style','banner');
  await pick('slide','slide_variant','inverse').click();await until('slide','slide_variant','inverse');
  await page.waitForFunction(()=>document.querySelector('#host-slide [data-ll-field=slide_variant] [data-ll-option=inverse]')?.getAttribute('aria-checked')==='true');
  assert.equal(await stored('slide','title_slide_style'),'banner');assert.equal(await stored('slide','slide_type'),'title');
  await pick('slide','slide_variant','inverse').click();await until('slide','slide_variant',null);
  await pick('profile','slide_variant','inverse').click();await until('profile','slide_variant','inverse');
  assert.equal(await stored('pub','slide_variant'),null);assert.equal(await stored('slide','slide_variant'),null);
  await publication.locator('[data-ll-tab=contents]').click();
  await pick('pub','chapter_start_variant','inverse').click();await until('pub','chapter_start_variant','inverse');
  assert.equal(await stored('pub','chapter_start_mode'),null);assert.equal(await stored('pub','slide_variant'),null);
  await block.locator('[data-ll-tab=appearance]').click();
  assert.equal(await page.locator('#host-block [data-ll-field=slide_variant]').count(),0);
  pass('Variant stores one choice on a Slide, a Design profile or for Chapter-start Slides, and picking it again removes it');

  await page.emulateMedia({forcedColors:'active'});await slide.locator('[data-ll-tab=slide]').click();await slide.screenshot({path:path.join(output,'slide-forced-colors.png')});await page.emulateMedia({forcedColors:'none'});
  assert.deepEqual(errors,[]);
}finally{await browser.close();}
