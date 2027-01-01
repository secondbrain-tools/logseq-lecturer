import {test, expect} from '@playwright/test';
import definition from '../../../config/schema.js';
import {resolveSchema, entityUuid, attr} from '../../../src/model.js';
import {initializeGraph, readyHost, call} from '../host.mjs';
import {withHost} from '../runtime.mjs';
import {ensureRibbonSchema} from '../schema-fixture.mjs';

test('saves a native Browser Pane in a disposable Logseq graph', async () => {
  await withHost(async context => {
    const {page} = context;
    let {frame} = await initializeGraph(context);
    const schema = await resolveSchema(definition);
    const tag = key => schema.tags.find(item => item.key === key);
    await frame.evaluate(() => window.logseq.updateSettings({
      outlineMode:'edit', nativeAuthoring:false, enableStyles:false,
    }));
    await ensureRibbonSchema(frame, schema, ['browser_display','browser_initial','browser_locked','browser_source','browser_service','browser_url','project_directory','port']);
    for (const key of ['browser','browser-pane','group']) {
      if (!await call(frame, 'Editor', 'getTag', tag(key).uuid)) {
        await call(frame,'Editor','createTag','lab.'+tag(key).name,{uuid:tag(key).uuid});
        await call(frame,'Editor','addTagExtends',tag(key).uuid,tag('block').uuid);
      }
    }
    await page.reload({waitUntil:'domcontentloaded'});
    ({frame} = await readyHost(context));
    const pub = await call(frame, 'Editor', 'createPage', 'Browser acceptance ' + Date.now(),
      {}, {createFirstBlock:false, redirect:false});
    const insert = async (parent, title, type) => {
      const node = await call(frame, 'Editor', 'insertBlock', entityUuid(parent), title, {sibling:false,end:true});
      if (type) await call(frame, 'Editor', 'addBlockTag', entityUuid(node), tag(type).uuid);
      return node;
    };
    await call(frame, 'Editor', 'addBlockTag', entityUuid(pub), tag('publication').uuid);
    const slide = await insert(pub, 'Architecture slide', 'slide');
    const browser = await insert(slide, 'Browser', 'browser');
    const group = await insert(browser, 'Demo', 'group');
    const pane = await insert(group, 'Sampling', 'browser-pane');
    const pair = await insert(slide, 'Live coding', 'browser');
    const ordinary = await insert(slide, 'Ordinary', 'group');
    await call(frame, 'App', 'pushState', 'page', {name:entityUuid(pub)});
    await frame.evaluate(() => window.logseq.hideMainUI());
    const controls = row => page.locator(`.ls-block[blockid="${entityUuid(row)}"]`).first().locator(':scope > .ll-outline-controls');
    const field = (row,key) => controls(row).locator(`[data-ll-field="${key}"]`);
    await expect(field(browser,'browser_display')).toHaveCount(1);
    await expect(field(group,'browser_initial')).toHaveCount(1);
    await expect(field(ordinary,'browser_initial')).toHaveCount(0);
    await expect(field(pane,'browser_initial')).toHaveCount(0);
    const input=field(pane,'browser_url').locator('input');
    await input.evaluate(el=>{for(let p=el;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;});
    await input.fill('https://example.org/demo');
    await input.press('Enter');
    const property=await call(frame,'Editor','getProperty',schema.properties.find(p=>p.key==='browser_url').apiKey);
    await expect.poll(async()=>{
      const rows=await call(frame,'DB','datascriptQuery',`[:find (pull ?e [*]) :in $ :where [?e :block/uuid #uuid "${entityUuid(pane)}"]]`);
      return attr(rows[0][0],property.ident??attr(property,'db/ident'))!=null || await controls(pane).locator('.ll-status').first().textContent();
    }).toBe(true);
    await expect(input).toBeEnabled();
    await page.reload({waitUntil:'domcontentloaded'});
    ({frame}=await readyHost(context));
    await expect(input).toHaveValue('https://example.org/demo');
    await controls(pair).locator('.ll-menu-button').click();
    await page.getByText('More settings',{exact:true}).filter({visible:true}).first().click();
    await frame.getByText('Live Coding',{exact:true}).click();
    await frame.getByLabel('Relative project folder').fill('demo');
    await frame.getByLabel('Preview port').fill('8080');
    await frame.getByLabel('Preview source').selectOption('service');
    await expect(frame.getByLabel('Service ID',{exact:true}).filter({visible:true}).last()).toHaveValue('vite');
    await frame.getByRole('button',{name:'Create live coding pair'}).click();
    await expect(frame.locator('details').filter({hasText:'Create live coding pair'}).last()).toContainText('Editor and Preview saved and verified.');
    const saved=await call(frame,'Editor','getBlock',entityUuid(pair),{includeChildren:true});
    expect(saved.children).toHaveLength(2);
  },{name:'browser-panes'});
});
