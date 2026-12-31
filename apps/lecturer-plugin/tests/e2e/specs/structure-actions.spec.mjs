import {test,expect} from '@playwright/test';
import {withHost} from '../runtime.mjs';
import {initializeGraph,readyHost,call} from '../host.mjs';
import {ensureRibbonSchema} from '../schema-fixture.mjs';
import definition from '../../../config/schema.js';
import {resolveSchema,entityUuid,entityId,attr,referenceIds} from '../../../src/model.js';

test('Lecture Ribbon opens after toolbar assignment and inline actions tag Chapters and Slides',async()=>{
  await withHost(async context=>{
    const {page}=context;
    let {frame}=await initializeGraph(context);
    const schema=await resolveSchema(definition);
    const tag=key=>schema.tags.find(t=>t.key===key).uuid;
    const editor=(method,...args)=>call(frame,'Editor',method,...args);
    await frame.evaluate(()=>window.logseq.updateSettings({outlineMode:'auto',nativeAuthoring:true}));
    await ensureRibbonSchema(frame,schema,['structure','date_mode']);
    if(!await editor('getTag',tag('chapter')))await editor('createTag','ll.Chapter',{uuid:tag('chapter')});
    await page.reload({waitUntil:'domcontentloaded'});
    ({frame}=await readyHost(context));
    const pub=entityUuid(await editor('createPage','Two dice '+Date.now(),{},{createFirstBlock:false,redirect:false}));
    const insert=async(parent,text)=>entityUuid(await editor('insertBlock',parent,text,{sibling:false,end:true}));
    const chapter=await insert(pub,'Predictions'),slide=await insert(chapter,'Which sum?'),body=await insert(slide,'Roll two dice.');
    const sibling=await insert(pub,'Results');
    await call(frame,'App','pushState','page',{name:pub});
    await frame.evaluate(()=>window.logseq.hideMainUI());
    const row=uuid=>page.locator('.ls-block[blockid="'+uuid+'"]').first().locator(':scope > .block-main-container');
    const button=uuid=>row(uuid).locator(':scope > .ll-tag-action');
    const tagged=async(uuid,key)=>{
      const id=entityId(await editor('getBlock',tag(key)));
      await expect.poll(async()=>referenceIds(attr(await editor('getBlock',uuid),'block/tags'))).toContain(id);
    };
    await expect(row(chapter)).toBeVisible();
    const toolbar=page.locator('a.button[aria-label="Lecturer"]').first();
    await toolbar.click();
    const menu=page.locator('.ll-outline-menu');
    await expect(menu.getByText('Settings…')).toBeVisible();
    await expect(menu.getByText('Settings…')).toHaveCSS('font-size',await page.locator('body').evaluate(body=>getComputedStyle(body).fontSize));
    await expect(menu.getByText('Set page as Lecture')).toBeEnabled();
    await expect(menu.getByText('Settings…')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(menu).toHaveCount(0);
    await expect(toolbar).toBeFocused();
    await toolbar.press('Enter');
    await menu.getByText('Set page as Lecture').click();
    await tagged(pub,'publication');
    await expect(page.locator('.ll-outline-controls[data-ll-node="'+pub+'"]').first()).toHaveAttribute('data-ll-mode','edit');
    await row(chapter).hover();
    await expect(button(chapter)).toHaveAccessibleName('Set as Chapter');
    await expect(button(chapter)).toHaveCSS('opacity','1');
    await expect(button(slide)).toHaveCount(0);
    await row(chapter).locator('.block-content-wrapper').first().click();
    await page.keyboard.press('End');
    await page.keyboard.type(' for today');
    await button(chapter).click();
    await tagged(chapter,'chapter');
    await expect.poll(async()=>attr(await editor('getBlock',chapter),'block/title')).toBe('Predictions for today');
    await row(slide).hover();
    await expect(button(slide)).toHaveAccessibleName('Set as Slide');
    await expect(button(slide)).toHaveCSS('border-top-width','0px');
    await row(slide).evaluate(row=>{
      row.style.setProperty('--lx-gray-11','rgb(96, 95, 98)');
      row.style.setProperty('--lx-accent-11','rgb(22, 111, 91)');
    });
    await expect(button(slide)).toHaveCSS('color','rgb(96, 95, 98)');
    await button(slide).hover();
    await expect(button(slide)).toHaveCSS('color','rgb(22, 111, 91)');
    await expect(button(slide)).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
    await expect(button(body)).toHaveCount(0);
    await button(slide).press('Enter');
    await tagged(slide,'slide');
    await expect(button(slide)).toHaveCount(0);
    await editor('moveBlock',sibling,slide,{children:true});
    await expect(row(sibling)).toBeVisible();
    await expect(button(sibling)).toHaveCount(0);
    await editor('moveBlock',sibling,pub,{children:true});
    await expect(button(sibling)).toHaveAccessibleName('Set as Chapter');
    const structure=schema.properties.find(p=>p.key==='structure');
    const flat=structure.choices.find(c=>c.key==='flat');
    await editor('upsertBlockProperty',pub,structure.apiKey,entityId(await editor('getBlock',flat.uuid)),{entityId:true});
    await expect(button(sibling)).toHaveAccessibleName('Set as Slide');
    // Sample in the click task so even a fast native write cannot race the assertion.
    const pending=await button(sibling).evaluate(button=>{
      button.click();
      return {
        disabled:button.disabled,busy:button.getAttribute('aria-busy'),label:button.getAttribute('aria-label'),
        tag:getComputedStyle(button.querySelector('svg')).display,
        indicator:getComputedStyle(button,'::before').borderTopStyle,opacity:getComputedStyle(button).opacity
      };
    });
    expect(pending).toEqual({disabled:true,busy:'true',label:'Setting as Slide…',tag:'none',indicator:'solid',opacity:'1'});
    await tagged(sibling,'slide');
    await expect(button(sibling)).toHaveCount(0);
    await expect(button(body)).toHaveCount(0);
    expect(attr(await editor('getBlock',body),'block/title')).toBe('Roll two dice.');
    await toolbar.press('Enter');
    await expect(menu.getByText('Settings…')).toBeVisible();
    await expect(menu.getByText('Checking page…')).toHaveCount(0);
    await expect(menu.getByText('Set page as Lecture')).toHaveCount(0);
    await menu.getByText('Settings…').click();
    await expect(frame.locator('#setup')).toBeVisible();
  },{name:'structure-actions'});
});
