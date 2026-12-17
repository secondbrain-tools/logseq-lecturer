import {test,expect} from '@playwright/test';
import fs from 'node:fs/promises';
import path from 'node:path';
import {withHost,outputRoot,writeJson} from '../runtime.mjs';
import {initializeGraph,readyHost,call} from '../host.mjs';
import {ensureRibbonSchema} from '../schema-fixture.mjs';
import {showField} from '../ribbon-ui.mjs';
import definition from '../../../config/schema.js';
import {resolveSchema,entityUuid,entityId,referenceIds,attr} from '../../../src/model.js';

/** Follows the user guide procedures "Edit publication settings" and "Size images and
 * other media" (user-doc/README.md) through the controls they name, and reads every
 * result back from the native DB. */
const FIELDS=['slide_layout','layout_common','document_layout','halign','valign','hide_title','hide_header','hide_footer',
  'tone','presentation_tone','document_tone','view','presentation_view','document_view','presentation_bullets','document_bullets',
  'transition','margin_right','presentation_media_size','document_media_size','presentation_media_width','presentation_media_height',
  'media_fit'];

test('README procedures: edit publication settings and size an image in the native host',async()=>{
 // The procedure installs the linked Layout fields; in a shared profile they would hide the
 // single Layout field that other specs edit. Run it in its own profile.
 test.skip(!/^readme/.test(process.env.LOGSEQ_E2E_PROFILE??''),'Run with LOGSEQ_E2E_PROFILE=readme-procedures (own graph).');
 await withHost(async context=>{
  const {page}=context;let ready=await initializeGraph(context),frame=ready.frame;
  const schema=await resolveSchema(definition),tag=k=>schema.tags.find(t=>t.key===k),prop=k=>schema.properties.find(p=>p.key===k);
  await frame.evaluate(()=>window.logseq.updateSettings({outlineMode:'edit',nativeAuthoring:false,enableStyles:false}));
  await ensureRibbonSchema(frame,schema,FIELDS);await page.reload({waitUntil:'domcontentloaded'});ready=await readyHost(context);frame=ready.frame;
  const pub=await call(frame,'Editor','createPage','README procedures '+Date.now(),{},{createFirstBlock:false,redirect:false});await call(frame,'Editor','addBlockTag',entityUuid(pub),tag('publication').uuid);
  const slide=await call(frame,'Editor','insertBlock',entityUuid(pub),'Procedure Slide',{sibling:false,end:true});await call(frame,'Editor','addBlockTag',entityUuid(slide),tag('slide').uuid);
  const block=await call(frame,'Editor','insertBlock',entityUuid(slide),'Procedure Block',{sibling:false,end:true});await call(frame,'Editor','addBlockTag',entityUuid(block),tag('block').uuid);
  await call(frame,'App','pushState','page',{name:entityUuid(pub)});await frame.evaluate(()=>window.logseq.hideMainUI());
  const controlsOf=n=>page.locator(`.ls-block[blockid="${entityUuid(n)}"]`).first().locator(':scope > .ll-outline-controls');
  const decoded=async(node,key)=>{
   const spec=prop(key),property=await call(frame,'Editor','getProperty',spec.apiKey);
   const rows=await call(frame,'DB','datascriptQuery',`[:find (pull ?e [*]) :in $ :where [?e :block/uuid #uuid "${entityUuid(node)}"]]`);
   const raw=attr(rows[0][0],property.ident??attr(property,'db/ident'));
   if(raw==null)return null;if(typeof raw!=='object')return raw;
   const id=referenceIds(raw)[0]??entityId(raw);
   if(spec.choices){for(const c of spec.choices)if(entityId(await call(frame,'Editor','getBlock',c.uuid))===id)return c.key;return 'unknown';}
   const value=await call(frame,'DB','datascriptQuery',`[:find (pull ?e [*]) :in $ :where [(ground ${id}) ?e]]`);
   return attr(value[0][0],'logseq.property/value')??attr(value[0][0],'block/title');
  };
  const stored=(node,key,value)=>expect.poll(()=>decoded(node,key),{timeout:15_000}).toEqual(value);
  const steps=[];const step=s=>{steps.push(s);console.log('PROCEDURE:',s);};

  // Edit publication settings.
  const s=controlsOf(slide);await s.locator('[data-ll-tab]').first().waitFor();
  const tabs=(await s.locator('[data-ll-tab]').allInnerTexts()).map(t=>t.trim().split(/\s/)[0]);
  expect(tabs.filter(t=>['Slide','Design','Animation','More'].includes(t)).slice(0,3)).toEqual(['Slide','Design','Animation']);
  await expect(s.locator('[data-ll-tab=slide]')).toHaveAttribute('aria-selected','true');
  await expect(s.locator('[data-ll-field=slide_type] [role=radiogroup]')).toBeVisible();await expect(s.locator('[data-ll-field=visibility] [role=radiogroup]')).toBeVisible();
  step('A Slide opens on its Slide tab with the tabs '+tabs.join(', ')+'; Slide type and Visibility are segments beside the heading');

  const gallery=s.locator('[data-ll-field=layout_common] [role=radiogroup]');await expect(gallery).toBeVisible();
  await gallery.locator('[data-ll-option=columns]').click();await stored(slide,'layout_common','columns');expect(await decoded(slide,'slide_layout')).toBeNull();
  await expect(s.locator('[data-ll-field=layout_common] .ll-field-label')).toContainText('Columns');
  step('One click on the Columns pictogram stores one Layout for both outputs; the word Columns appears beside the name');
  const linear=s.locator('[data-ll-field=document_layout] .ll-toggle');
  await linear.click();await stored(slide,'document_layout','flow');await expect(gallery).toBeVisible();
  await s.locator('[data-ll-field=document_layout] .ll-toggle').click();await stored(slide,'document_layout',null);
  step('Linear in document stores the document layout Flow beside the shared layout and removes it again');
  await gallery.locator('[data-ll-option=rows]').click();await stored(slide,'slide_layout','rows');await stored(slide,'layout_common',null);
  await expect(s.locator('[data-ll-field=layout_common] [data-ll-option=rows]')).toHaveAttribute('aria-checked','true');
  await expect(s.locator('[data-ll-field=document_layout] .ll-toggle')).toHaveAttribute('aria-disabled','true');
  await expect(s.locator('[data-ll-field=document_layout] .ll-toggle')).toHaveAttribute('aria-pressed','true');
  await s.locator('[data-ll-field=layout_common] [data-ll-option=columns]').click();await stored(slide,'layout_common','columns');await stored(slide,'slide_layout',null);
  step('Rows is stored for the presentation only, the Layout stays one control and Linear in document is on and dimmed; Columns replaces it for both outputs');

  const grid=s.locator('[data-ll-field=halign] .ll-align-grid');await expect(grid).toBeVisible();
  await grid.locator('[data-ll-option=center-center]').click();await stored(slide,'halign','center');await stored(slide,'valign','center');
  await s.locator('[data-ll-field=halign] .ll-align-grid [data-ll-option=center-center]').click();await stored(slide,'halign',null);await stored(slide,'valign',null);
  step('One click in the Align grid sets horizontal and vertical placement together; a second click removes both');

  const title=s.locator('[data-ll-field=hide_title] .ll-toggle');await expect(title).toHaveAttribute('data-ll-state','fallback-on');
  await title.click();await stored(slide,'hide_title',true);
  await s.locator('[data-ll-field=hide_title] .ll-toggle').click({button:'right'});
  await page.getByRole('menuitem',{name:'Reset to default',exact:true}).click();await stored(slide,'hide_title',null);
  await s.locator('[data-ll-field=hide_title] .ll-toggle').focus();await page.keyboard.press('Shift+F10');
  await page.locator('.ll-explicit-menu [role=menuitem]').nth(1).click();await stored(slide,'hide_title',false);
  await s.locator('[data-ll-field=hide_title] .ll-toggle').click({button:'right'});await page.getByRole('menuitem',{name:'Reset to default',exact:true}).click();await stored(slide,'hide_title',null);
  step('The Title toggle stores the opposite of its default on click; its menu (right click, Shift+F10) stores the default itself and offers Reset to default');

  const visibility=s.locator('[data-ll-field=visibility]');await expect(visibility.locator('[role=radio][aria-checked=true]')).toHaveText(/Always/);
  await visibility.locator('[data-ll-option=hidden]').click();await stored(slide,'visibility','hidden');
  await s.locator('[data-ll-field=visibility] [data-ll-option=hidden]').click();await stored(slide,'visibility',null);
  step('Visibility reads Always by default; clicking the selected segment again removes the local value');

  const b=controlsOf(block);await showField(b,'tone');
  await b.locator('[data-ll-field=tone] [data-ll-option=warning]').click();await stored(block,'tone','warning');
  await expect(b.locator('[data-ll-field=tone] .ll-field-label')).toContainText('Warning');
  await b.locator('[data-ll-link=split][data-ll-setting=Tone]').click();await expect(b.locator('[data-ll-field=document_tone]')).toBeVisible();
  expect(await decoded(block,'document_tone')).toBeNull();expect(await decoded(block,'presentation_tone')).toBeNull();
  await b.locator('[data-ll-field=document_tone] [data-ll-option=info]').click();await stored(block,'document_tone','info');
  const join=b.locator('[data-ll-link=join][data-ll-setting=Tone]');await expect(join).toHaveAttribute('aria-label',/Join: use Warning for both outputs/);
  await join.click();await stored(block,'document_tone',null);await stored(block,'tone','warning');
  await expect(b.locator('[data-ll-field=document_tone]')).toHaveCount(0);
  await b.locator('[data-ll-field=tone] [data-ll-option=warning]').click();await stored(block,'tone',null);
  step('Tone is one swatch row; Set per output stores nothing, a document tone splits it, Join names Warning and brings it back');

  const bullets=b.locator('[data-ll-field=presentation_bullets] .ll-toggle');await showField(b,'presentation_bullets');
  // A click stores the opposite of the default the toggle shows.
  const shown=await bullets.getAttribute('data-ll-state');expect(shown).toMatch(/^fallback-(on|off)$/);const expected=shown==='fallback-off';
  await bullets.click();await stored(block,'presentation_bullets',expected);await stored(block,'document_bullets',expected);
  await expect(b.locator('[data-ll-field=document_bullets]')).toHaveCount(0);
  await b.locator('[data-ll-field=presentation_bullets] .ll-toggle').click();await stored(block,'presentation_bullets',null);await stored(block,'document_bullets',null);
  step('Bullets is one toggle that stores the same value for both outputs and removes both');

  await showField(s,'margin_right');const right=s.locator('[data-ll-field=margin_right] input');
  await right.fill('12px');await right.press('Tab');await stored(slide,'margin_right','12px');await expect(s.locator('[data-ll-field=margin_right] input')).toHaveValue('12px');
  step('In Design, Spacing and Margin sides open the edges; a margin left with Tab is saved');

  // Size images and other media.
  const assets=path.join(ready.graph.path,'assets');await fs.mkdir(assets,{recursive:true});
  await fs.writeFile(path.join(assets,'procedure-image.svg'),'<svg xmlns="http://www.w3.org/2000/svg" width="80" height="40"><rect width="80" height="40" fill="#345678"/></svg>');
  const image=await call(frame,'Editor','insertBlock',entityUuid(slide),'![Procedure image](../assets/procedure-image.svg)',{sibling:false,end:true});
  const imageHost=page.locator(`.ls-block[blockid="${entityUuid(image)}"]`).first();
  await imageHost.locator('.block-content-wrapper').first().click();await imageHost.getByRole('button',{name:'Image formatting',exact:true}).click();
  const m=imageHost;await expect(m.locator('[data-ll-tab=image]')).toHaveAttribute('aria-selected','true');
  const sizeRows=[m.locator('[data-ll-field=presentation_media_size] [role=radiogroup]'),m.locator('[data-ll-field=document_media_size] [role=radiogroup]')];
  await expect(sizeRows[0]).toBeVisible();await expect(sizeRows[1]).toBeVisible();
  expect(await sizeRows[0].locator('[role=radio]').allInnerTexts()).toEqual(['Fit','Fill','Fixed','Original']);
  expect(await sizeRows[1].locator('[role=radio]').allInnerTexts()).toEqual(['Text width','Original','Fixed']);
  expect((await sizeRows[0].boundingBox()).y).toBeLessThan((await sizeRows[1].boundingBox()).y);
  step('The Image tab shows the presentation size row above the document row with the segments the guide names');
  await sizeRows[0].locator('[data-ll-option=fixed]').click();await stored(image,'presentation_media_size','fixed');
  const width=m.locator('[data-ll-field=presentation_media_width] input');await expect(width).toBeVisible();
  await width.fill('18');await width.press('Tab');await stored(image,'presentation_media_width','18em');await expect(m.locator('[data-ll-field=presentation_media_width] input')).toHaveValue('18em');
  const height=m.locator('[data-ll-field=presentation_media_height] input');await height.fill('10em');await height.press('Tab');await stored(image,'presentation_media_height','10em');
  step('Fixed shows Width and Height; 18 left with Tab is stored and shown as 18em');
  const crop=m.locator('[data-ll-field=media_fit] .ll-toggle');await expect(crop).toBeVisible();
  await crop.click();await stored(image,'media_fit','cover');
  await m.locator('[data-ll-field=media_fit] .ll-toggle').click({button:'right'});
  await expect(page.locator('.ll-explicit-menu [role=menuitem]')).toHaveText(['Fill frame and crop edges','Show whole image','Reset to default']);
  await page.getByRole('menuitem',{name:'Reset to default',exact:true}).click();await stored(image,'media_fit',null);
  step('Crop to fill appears beside a Fixed size with width and height, stores Fill frame and crop edges, and its menu names both values');
  await m.locator('[data-ll-field=document_media_size] [data-ll-option=original]').click();await stored(image,'document_media_size','original');
  const caption=m.locator('[data-ll-field=figure_caption] input');await expect(caption).toBeVisible();
  await caption.fill('Procedure caption');await caption.press('Tab');await stored(image,'figure_caption','Procedure caption');
  step('The document row stores Original; the Caption on the Image tab is saved with Tab');
  await expect(page.locator('.ll-status.ll-error')).toHaveCount(0);
  await page.screenshot({path:path.join(outputRoot,'readme-procedures.png')});
  await writeJson(path.join(outputRoot,'readme-procedures.json'),{host:ready.host,build:ready.build,steps});
 },{name:'readme-procedures'});
});
