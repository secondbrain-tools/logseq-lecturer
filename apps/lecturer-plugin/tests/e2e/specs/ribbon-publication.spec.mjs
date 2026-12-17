import {test,expect} from '@playwright/test';
import path from 'node:path';
import {withHost,outputRoot,writeJson} from '../runtime.mjs';
import {initializeGraph,readyHost,call} from '../host.mjs';
import {ensureRibbonSchema} from '../schema-fixture.mjs';
import {showField,choose} from '../ribbon-ui.mjs';
import definition from '../../../config/schema.js';
import {resolveSchema,entityUuid,entityId,attr,referenceIds} from '../../../src/model.js';

// Task 4.2 of refine-content-ribbons: Lecture controls and the retired-value notice
// write and read back through the native host; opening and expanding never writes.
test('Ribbon Lecture controls and the retired-value notice persist through native writes',async()=>{
 await withHost(async context=>{
  const {page}=context;let ready=await initializeGraph(context),frame=ready.frame;
  const schema=await resolveSchema(definition),tag=k=>schema.tags.find(t=>t.key===k),prop=k=>schema.properties.find(p=>p.key===k);
  await frame.evaluate(()=>window.logseq.updateSettings({outlineMode:'edit',nativeAuthoring:false,enableStyles:false}));
  await ensureRibbonSchema(frame,schema,['structure','date_mode','date_label','date_format','footer_left','slide_variant','chapter_start_variant','document_columns','position']);
  await page.reload({waitUntil:'domcontentloaded'});ready=await readyHost(context);frame=ready.frame;
  const workspace=await call(frame,'Editor','createPage','Lecture controls '+Date.now(),{},{createFirstBlock:false,redirect:false});
  const insert=async(parent,title,type)=>{const n=await call(frame,'Editor','insertBlock',entityUuid(parent),title,{sibling:false,end:true});await call(frame,'Editor','addBlockTag',entityUuid(n),tag(type).uuid);return n;};
  const pub=await insert(workspace,'Controls publication','publication'),slide=await insert(pub,'Controls slide','slide'),block=await insert(slide,'Controls block','block');
  await call(frame,'App','pushState','page',{name:entityUuid(workspace)});await frame.evaluate(()=>window.logseq.hideMainUI());
  const controls=n=>page.locator(`.ls-block[blockid="${entityUuid(n)}"]`).first().locator(':scope > .ll-outline-controls');
  const raw=async(node,key)=>{const property=await call(frame,'Editor','getProperty',prop(key).apiKey);const rows=await call(frame,'DB','datascriptQuery',`[:find (pull ?e [*]) :in $ :where [?e :block/uuid #uuid "${entityUuid(node)}"]]`);return attr(rows[0][0],property.ident??attr(property,'db/ident'))??null;};
  const choiceKeys=async(node,key)=>{const value=await raw(node,key);if(value==null)return null;const ids=referenceIds(Array.isArray(value)?value:[value]);const keys=[];
   for(const c of prop(key).choices)if(ids.includes(entityId(await call(frame,'Editor','getBlock',c.uuid))))keys.push(c.key);return keys.sort();};
  const literal=async(node,key)=>{const value=await raw(node,key);if(value==null||typeof value!=='object')return value;const id=referenceIds([value])[0]??entityId(value);
   const rows=await call(frame,'DB','datascriptQuery',`[:find (pull ?e [*]) :in $ :where [(ground ${id}) ?e]]`);return attr(rows[0][0],'logseq.property/value')??attr(rows[0][0],'block/title');};
  const steps=[];const step=s=>{steps.push(s);console.log('NATIVE:',s);};

  // Outputs: two toggles; the last output that is on cannot be turned off.
  const pc=controls(pub);const outputs=await showField(pc,'outputs');
  await expect(outputs.locator('[data-ll-option]')).toHaveCount(2);await expect(outputs.locator('[data-ll-option=none]')).toHaveCount(0);
  await expect(outputs).toContainText('Both · default');expect(await raw(pub,'outputs')).toBeNull();
  await outputs.locator('[data-ll-option=document]').click();
  await expect.poll(()=>choiceKeys(pub,'outputs'),{timeout:15_000}).toEqual(['presentation']);
  await expect(outputs.locator('[data-ll-option=presentation]')).toHaveAttribute('aria-disabled','true');await expect(outputs).toContainText('Presentation only');
  await outputs.locator('[data-ll-option=presentation]').click({force:true});await page.waitForTimeout(1000);
  expect(await choiceKeys(pub,'outputs')).toEqual(['presentation']);
  await outputs.locator('[data-ll-option=document]').click();
  await expect.poll(()=>choiceKeys(pub,'outputs'),{timeout:15_000}).toEqual(['document','presentation']);
  step('Turning Document off stores Presentation only; the remaining output is locked; turning Document on stores both');

  // A stored No outputs is shown with a notice and is not rewritten by opening the editor.
  const none=entityId(await call(frame,'Editor','getBlock',prop('outputs').choices.find(c=>c.key==='none').uuid));
  await call(frame,'Editor','removeBlockProperty',entityUuid(pub),prop('outputs').apiKey);await expect.poll(()=>raw(pub,'outputs'),{timeout:15_000}).toBeNull();
  await call(frame,'Editor','upsertBlockProperty',entityUuid(pub),prop('outputs').apiKey,[none],{entityId:true});
  await expect.poll(()=>choiceKeys(pub,'outputs'),{timeout:15_000}).toEqual(['none']);
  const stale=pc.locator('[data-ll-field=outputs] .ll-stored-notice');await expect(stale).toContainText('Stored: No outputs.');
  await expect(pc.locator('[data-ll-field=outputs] [aria-pressed=true]')).toHaveCount(0);
  await page.waitForTimeout(1500);expect(await choiceKeys(pub,'outputs')).toEqual(['none']);
  await stale.getByRole('button',{name:'Reset Outputs to the default of both outputs',exact:true}).click();
  await expect.poll(()=>raw(pub,'outputs'),{timeout:15_000}).toBeNull();await expect(stale).toHaveCount(0);
  step('A stored No outputs shows the notice without a write; Reset removes the value');

  // Structure stays a segmented control and Date shows its text input on the same line.
  await choose(pc,'structure','flat');await expect.poll(()=>choiceKeys(pub,'structure'),{timeout:15_000}).toEqual(['flat']);
  await choose(pc,'date_mode','custom');await expect.poll(()=>choiceKeys(pub,'date_mode'),{timeout:15_000}).toEqual(['custom']);
  const label=pc.locator('[data-ll-field=date_label] input');await expect(label).toBeVisible();
  const line=await pc.evaluate(el=>{const a=el.querySelector('[data-ll-field=date_mode] [role=radiogroup]').getBoundingClientRect(),b=el.querySelector('[data-ll-field=date_label] input').getBoundingClientRect();return a.bottom>b.top&&b.bottom>a.top;});
  expect(line).toBe(true);
  await label.fill('Winter term 2026');await label.press('Enter');
  await expect.poll(()=>literal(pub,'date_label'),{timeout:15_000}).toBe('Winter term 2026');
  step('Structure Flat and Date Text with "Winter term 2026" are stored; the text input shares the line with the Date choice');

  // add-date-format-setting: Date format stays offered beside a custom text; Default removes the stored key.
  await choose(pc,'date_format','long-en');await expect.poll(()=>choiceKeys(pub,'date_format'),{timeout:15_000}).toEqual(['long-en']);
  await choose(pc,'date_format','');await expect.poll(()=>choiceKeys(pub,'date_format'),{timeout:15_000}).toBeNull();
  step('Date format Long (English) is stored natively beside Date Text, and Default removes it');

  // fill-slide-footer-from-publication: a text with placeholders is stored and shown as typed.
  let left=(await showField(pc,'footer_left')).locator('input');
  await left.fill('{title} – {slide} / {slides}');await left.press('Tab');
  await expect.poll(()=>literal(pub,'footer_left'),{timeout:15_000}).toBe('{title} – {slide} / {slides}');
  await page.reload({waitUntil:'domcontentloaded'});ready=await readyHost(context);frame=ready.frame;
  await call(frame,'App','pushState','page',{name:entityUuid(workspace)});await frame.evaluate(()=>window.logseq.hideMainUI());
  left=(await showField(controls(pub),'footer_left')).locator('input');
  await expect(left).toHaveValue('{title} – {slide} / {slides}');
  await left.fill('');await left.press('Tab');await expect.poll(()=>raw(pub,'footer_left'),{timeout:15_000}).toBeNull();
  await expect(left).toHaveAttribute('placeholder','Template default');
  step('Footer left "{title} – {slide} / {slides}" is stored natively unchanged, shown again after a reload, and clearing removes it');

  // add-inverse-slide-variant: both variants are stored natively; picking the choice again removes it.
  for(const key of ['slide_variant','chapter_start_variant']){
    const inverse=async()=>(await showField(controls(pub),key)).locator('[data-ll-option=inverse]');
    await (await inverse()).click();await expect.poll(()=>choiceKeys(pub,key),{timeout:15_000}).toEqual(['inverse']);
    await (await inverse()).click();await expect.poll(()=>choiceKeys(pub,key),{timeout:15_000}).toBeNull();
  }
  step('Slide variant and Chapter-start variant store Inverse natively, and picking it again removes it');

  // Columns is a segmented control of 1 and 2.
  const bc=controls(block);const columns=await showField(bc,'document_columns');
  await expect(columns.locator('[role=radio]')).toHaveText(['1','2']);
  await choose(bc,'document_columns','2');await expect.poll(()=>literal(block,'document_columns'),{timeout:15_000}).toBe(2);
  await choose(bc,'document_columns','');await expect.poll(()=>raw(block,'document_columns'),{timeout:15_000}).toBeNull();
  step('Columns 2 is stored as the number 2 and removed again by its second activation');

  // A stored retired value is disclosed read-only; removing it natively removes the notice.
  await call(frame,'Editor','upsertBlockProperty',entityUuid(block),prop('position').apiKey,'left: 2em');
  await expect.poll(()=>literal(block,'position'),{timeout:15_000}).toBe('left: 2em');
  const notice=bc.locator('.ll-retired-notice');await expect(notice).toBeVisible();
  await expect(notice.locator('summary')).toHaveText('1 retired value stored');await notice.locator('summary').click();
  await expect(notice).toContainText('Custom block position');await expect(notice).toContainText('left: 2em');await expect(notice.locator('button')).toHaveCount(0);
  await expect(bc.locator('[data-ll-field=position]')).toHaveCount(0);
  await page.waitForTimeout(1500);expect(await literal(block,'position')).toBe('left: 2em');
  await page.screenshot({path:path.join(outputRoot,'ribbon-publication-native.png')});
  await call(frame,'Editor','removeBlockProperty',entityUuid(block),prop('position').apiKey);
  await expect(notice).toHaveCount(0);
  step('The retired-value notice lists Custom block position without an action and writes nothing; removing the property natively removes it');

  await writeJson(path.join(outputRoot,'ribbon-publication-native.json'),{host:ready.host,build:ready.build,steps});
 },{name:'ribbon-publication'});
});
