import {test,expect} from '@playwright/test';
import path from 'node:path';
import {withHost,outputRoot,writeJson} from '../runtime.mjs';
import {initializeGraph,readyHost,call} from '../host.mjs';
import {ensureRibbonSchema} from '../schema-fixture.mjs';
import {showField,choose,fieldSelect} from '../ribbon-ui.mjs';
import definition from '../../../config/schema.js';
import {resolveSchema,entityUuid,entityId,entityIdent,attr,referenceIds} from '../../../src/model.js';
test('Ribbon header and detail edits persist through the native guarded editor',async()=>{
 await withHost(async context=>{
  const {page}=context;let ready=await initializeGraph(context),frame=ready.frame;
  const schema=await resolveSchema(definition),tag=k=>schema.tags.find(t=>t.key===k),property=k=>schema.properties.find(p=>p.key===k);
  await frame.evaluate(()=>window.logseq.updateSettings({outlineMode:'edit',nativeAuthoring:false,enableStyles:false}));
  await ensureRibbonSchema(frame,schema,['transition','margin_right']);await page.reload({waitUntil:'domcontentloaded'});ready=await readyHost(context);frame=ready.frame;
  const pub=await call(frame,'Editor','createPage','Ribbon acceptance '+Date.now(),{},{createFirstBlock:false,redirect:false});await call(frame,'Editor','addBlockTag',entityUuid(pub),tag('publication').uuid);
  const slide=await call(frame,'Editor','insertBlock',entityUuid(pub),'Ribbon Slide',{sibling:false,end:true});await call(frame,'Editor','addBlockTag',entityUuid(slide),tag('slide').uuid);
  const block=await call(frame,'Editor','insertBlock',entityUuid(slide),'Ribbon body',{sibling:false,end:true});await call(frame,'Editor','addBlockTag',entityUuid(block),tag('block').uuid);
  await call(frame,'App','pushState','page',{name:entityUuid(pub)});await frame.evaluate(()=>window.logseq.hideMainUI());
  const host=page.locator(`.ls-block[blockid="${entityUuid(slide)}"]`).first(),controls=host.locator(':scope > .ll-outline-controls');
  // Slide opens on its Slide tab; Layout is a gallery there and Slide type and Visibility are header segments.
  await expect(controls.locator('[data-ll-tab=slide]')).toHaveAttribute('aria-selected','true');
  await choose(controls,'slide_layout','columns');await expect(fieldSelect(controls,'slide_layout')).toHaveValue('columns');
  const layoutDetails=controls.locator('.ll-ribbon-detail').filter({has:page.locator('[data-ll-field=layout_gap]')});
  await layoutDetails.locator('summary').click();await page.waitForTimeout(500);await expect(layoutDetails).toHaveJSProperty('open',true);await expect(layoutDetails.locator('.ll-detail-body')).toBeVisible();await expect(layoutDetails.locator('.ll-detail-body')).toBeInViewport();const gap=fieldSelect(controls,'layout_gap');await choose(controls,'layout_gap','medium');await expect(gap).toBeEnabled();await expect(gap).toHaveValue('medium');await expect(layoutDetails.locator('.ll-detail-body')).toBeInViewport();await page.keyboard.press('Escape');
  const chromeField=await showField(controls,'hide_chrome'),chrome=fieldSelect(controls,'hide_chrome');await expect(chromeField.locator('.ll-toggle')).toBeVisible();expect(await chromeField.evaluate(el=>!!el.closest('details'))).toBe(false);await choose(controls,'hide_chrome','true');await expect(chrome).toBeEnabled();await expect(chrome).toHaveValue('true');await expect(chromeField.locator('.ll-toggle')).toHaveAttribute('data-ll-state',/^local-/);
  const typeField=controls.locator('[data-ll-field=slide_type]'),type=fieldSelect(controls,'slide_type');await expect(typeField.locator('[role=radiogroup]')).toBeVisible();await expect(type).toHaveValue('standard');await expect(typeField).toHaveAttribute('data-ll-value-state','unset');await choose(controls,'slide_type','title');await expect(type).toBeEnabled();await expect(type).toHaveValue('title');
  // Activating the stored segment again removes the local value.
  await choose(controls,'slide_type','');await expect(type).toHaveValue('standard');await expect(typeField).toHaveAttribute('data-ll-value-state','unset');await choose(controls,'slide_type','title');await expect(type).toBeEnabled();
  const visibilityField=controls.locator('[data-ll-field=visibility]'),visibility=fieldSelect(controls,'visibility');
  const visibilityIdent=entityIdent(await call(frame,'Editor','getProperty',property('visibility').apiKey));
  const readVisibility=async()=>{
    const rows=await call(frame,'DB','datascriptQuery',`[:find (pull ?e [*]) :in $ :where [?e :block/uuid #uuid "${entityUuid(slide)}"]]`);
    return attr(rows[0][0],visibilityIdent);
  };
  const selected=visibilityField.locator('[role=radio][aria-checked=true]');
  const checkDefault=async()=>{
    await expect(selected).toHaveAttribute('data-ll-option','presentation');
    await expect(selected).toHaveAttribute('data-ll-state','fallback');
    await expect(visibilityField).toHaveAttribute('data-ll-value-state','unset');
    expect(await readVisibility()).toBeUndefined();
  };
  await checkDefault();
  for(const key of ['hidden','presentation','show']){
    await choose(controls,'visibility',key);
    await expect(visibility).toBeEnabled();
    await expect(visibility).toHaveValue(key);
    await expect(selected).toHaveAttribute('data-ll-state','local');
    const choice=property('visibility').choices.find(c=>c.key===key);
    expect(referenceIds(await readVisibility())).toContain(entityId(await call(frame,'Editor','getBlock',choice.uuid)));
  }
  const always=await readVisibility();
  for(const key of ['standard','title']){
    await choose(controls,'slide_type',key);
    await expect(type).toBeEnabled();
    await expect(type).toHaveValue(key);
    await expect(visibility).toHaveValue('show');
    expect(await readVisibility()).toEqual(always);
  }
  await choose(controls,'visibility','');
  await checkDefault();
  await showField(controls,'margin_left');const left=controls.locator('[data-ll-field=margin_left] input');await left.fill('12px');await left.press('Enter');await expect(left).toBeEnabled();await expect(left).toHaveValue('12px');await expect(controls.locator('.ll-status.ll-error')).toHaveCount(0);
  const right=controls.locator('[data-ll-field=margin_right] input');
  await left.fill('14px');
  await right.click();
  await expect(right).toBeFocused();
  await right.fill('16px');
  await right.press('Tab');
  await expect(controls.locator('[data-ll-field=margin_left]')).toHaveAttribute('data-ll-value-state','set');
  await expect(controls.locator('[data-ll-field=margin_right]')).toHaveAttribute('data-ll-value-state','set');
  await expect(controls.locator('.ll-status.ll-error')).toHaveCount(0);
  await expect(left).toHaveValue('14px');
  await expect(right).toHaveValue('16px');
  const blockControls=page.locator(`.ls-block[blockid="${entityUuid(block)}"]`).first().locator(':scope > .ll-outline-controls');
  await showField(blockControls,'block_type');const blockType=blockControls.locator('[data-ll-field=block_type] select');await expect(blockType).toBeVisible();await blockType.selectOption('table');await expect(blockType).toBeEnabled();await expect(blockType).toHaveValue('table');
  const changedBlock=await call(frame,'Editor','getBlock',entityUuid(block));expect(referenceIds(attr(changedBlock,'block/tags'))).toContain(entityId(await call(frame,'Editor','getBlock',tag('table').uuid)));
  await call(frame,'Editor','upsertBlockProperty',entityUuid(slide),property('transition').apiKey,entityId(await call(frame,'Editor','getBlock',property('transition').choices.find(c=>c.key==='inherit').uuid)),{entityId:true});
  await showField(controls,'transition');const transition=controls.locator('[data-ll-field=transition] select');await expect(transition).toHaveValue('inherit');await expect(transition.locator('option[value=""]')).toHaveCount(0);await controls.getByRole('button',{name:'Reset Transition to defaults',exact:true}).click();await expect(transition).toHaveValue('');await expect(transition.locator('option[value=inherit]')).toHaveCount(0);
  const rows=await call(frame,'DB','datascriptQuery',`[:find (pull ?e [*]) :in $ :where [?e :block/uuid #uuid "${entityUuid(slide)}"]]`),raw=rows[0][0];expect(referenceIds(attr(raw,'block/tags'))).toContain(entityId(await call(frame,'Editor','getBlock',tag('slide').uuid)));
  expect(attr(raw,'block/title')).toBe('Ribbon Slide');
  // Existing local visibility remains valid when a node becomes a Lecture.
  const restricted=await call(frame,'Editor','insertBlock',entityUuid(pub),'Existing restricted publication',{sibling:false,end:true});await call(frame,'Editor','addBlockTag',entityUuid(restricted),tag('block').uuid);
  const restrictedHost=page.locator(`.ls-block[blockid="${entityUuid(restricted)}"]`).first(),restrictedControls=restrictedHost.locator(':scope > .ll-outline-controls');
  const restrictedVisibility=fieldSelect(restrictedControls,'visibility');await showField(restrictedControls,'visibility');await choose(restrictedControls,'visibility','hidden');await expect(restrictedVisibility).toBeEnabled();await expect(restrictedVisibility).toHaveValue('hidden');
  await call(frame,'Editor','removeBlockTag',entityUuid(restricted),tag('block').uuid);await call(frame,'Editor','addBlockTag',entityUuid(restricted),tag('publication').uuid);
  await expect(restrictedControls.locator('[data-ll-field=visibility]')).toHaveCount(0);await expect(restrictedControls.locator('.ll-publication-restriction')).toContainText('restricts export');
  const installedVisibility=await call(frame,'Editor','getProperty',property('visibility').apiKey);
  const readRestriction=async()=>{const records=await call(frame,'DB','datascriptQuery',`[:find (pull ?e [*]) :in $ :where [?e :block/uuid #uuid "${entityUuid(restricted)}"]]`);return attr(records[0][0],entityIdent(installedVisibility));};
  const beforeRecovery=await readRestriction();expect(beforeRecovery).toBeDefined();await restrictedControls.getByRole('button',{name:'Inspect native fields',exact:true}).click();
  expect(await readRestriction()).toEqual(beforeRecovery);
  await call(frame,'Editor','removeBlockProperty',entityUuid(restricted),property('visibility').apiKey);await expect(restrictedControls.locator('.ll-publication-restriction')).toHaveCount(0);
  await page.screenshot({path:path.join(outputRoot,'ribbon-native.png')});await writeJson(path.join(outputRoot,'ribbon-native.json'),{host:ready.host,build:ready.build,node:raw,fields:['slide_type','visibility','margin_left']});
 },{name:'ribbon-native'});
});
