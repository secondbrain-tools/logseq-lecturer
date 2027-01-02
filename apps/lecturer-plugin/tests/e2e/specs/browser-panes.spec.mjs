import {test, expect} from '@playwright/test';
import definition from '../../../config/schema.js';
import {resolveSchema, entityUuid, attr} from '../../../src/model.js';
import {initializeGraph, readyHost, call} from '../host.mjs';
import {withHost, outputRoot} from '../runtime.mjs';
import {ensureRibbonSchema} from '../schema-fixture.mjs';
import {choose, fieldSelect, showField} from '../ribbon-ui.mjs';

test('saves a native Browser Pane in a disposable Logseq graph', async () => {
  await withHost(async context => {
    const {page} = context;
    let {frame} = await initializeGraph(context);
    const schema = await resolveSchema(definition);
    const tag = key => schema.tags.find(item => item.key === key);
    await frame.evaluate(() => window.logseq.updateSettings({
      outlineMode:'edit', nativeAuthoring:false, enableStyles:false,
    }));
    const browserFields = schema.properties.filter(p => p.export?.path?.startsWith('browser.'));
    await ensureRibbonSchema(frame, schema, browserFields.map(p => p.key));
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
    const docs = await insert(browser, 'Docs', 'browser-pane');
    const standalone = await insert(slide, 'Standalone', 'browser-pane');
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
    await expect(field(standalone,'browser_display')).toBeVisible();
    await expect(field(standalone,'browser_initial')).toHaveCount(0);
    await expect(controls(standalone).locator('.ll-group-note')).toContainText('directly inside a Browser');
    for (const mode of ['browser','focus','embed']) {
      await expect(field(standalone,'browser_display').locator(`[data-ll-option="${mode}"]`)).toBeVisible();
    }
    await choose(controls(standalone),'browser_display','focus');
    await expect(fieldSelect(controls(standalone),'browser_display')).toHaveValue('focus');
    await expect(field(standalone,'browser_height')).toHaveCount(0);
    await choose(controls(standalone),'browser_size','custom');
    await expect(field(standalone,'browser_height')).toBeVisible();
    await expect(field(standalone,'browser_session')).toBeVisible();
    await expect(field(standalone,'browser_page_key')).toBeVisible();
    await controls(standalone).screenshot({path:outputRoot+'/standalone-browser-pane.png'});
    await choose(controls(standalone),'browser_size','fill');
    await expect(field(standalone,'browser_height')).toHaveCount(0);
    await call(frame,'Editor','moveBlock',entityUuid(standalone),entityUuid(browser),{children:true});
    await expect(field(standalone,'browser_initial')).toBeVisible();
    await expect(field(standalone,'browser_display')).toHaveCount(0);
    await call(frame,'Editor','moveBlock',entityUuid(standalone),entityUuid(group),{children:true});
    await expect(field(standalone,'browser_url')).toBeVisible();
    await expect(field(standalone,'browser_initial')).toHaveCount(0);
    await expect(controls(standalone).locator('.ll-group-note')).toContainText('on the Group');
    await expect(field(docs,'browser_initial')).toBeVisible();
    await expect(field(docs,'browser_initial').locator('[data-ll-option=shown]')).toHaveAttribute('data-ll-state','fallback');
    await expect(controls(docs).locator('.ll-task-group').first()).toHaveAttribute('data-ll-group','tag:Tab');
    await expect(field(docs,'browser_locked')).toBeVisible();
    await choose(controls(docs),'browser_initial','tab');
    await expect(fieldSelect(controls(docs),'browser_initial')).toHaveValue('tab');
    await expect(field(docs,'browser_locked')).toHaveCount(0);
    const icon=field(docs,'icon').locator('input');
    await expect(field(docs,'icon').locator('datalist option[value="favicon"]')).toHaveCount(1);
    await icon.fill('favicon');
    await icon.press('Enter');
    await expect(icon).toBeEnabled();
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
    await expect(icon).toHaveValue('favicon');
    await expect(fieldSelect(controls(docs),'browser_initial')).toHaveValue('tab');
    await choose(controls(pane),'browser_source','code-server');
    await choose(controls(pane),'project_source','project');
    const saveText=async (key,value)=>{
      const element=(await showField(controls(pane),key)).locator('input');
      await element.fill(value);
      await element.press('Enter');
      await expect(element).toBeEnabled();
      const prop=await call(frame,'Editor','getProperty',schema.properties.find(p=>p.key===key).apiKey);
      await expect.poll(async()=>{
        const rows=await call(frame,'DB','datascriptQuery',`[:find (pull ?e [*]) :in $ :where [?e :block/uuid #uuid "${entityUuid(pane)}"]]`);
        const cell=attr(rows[0][0],prop.ident??attr(prop,'db/ident'));
        if(!cell?.id)return cell;
        const values=await call(frame,'DB','datascriptQuery',`[:find ?title :where [${cell.id} :block/title ?title]]`);
        return values[0]?.[0];
      }).toBe(value);
    };
    await saveText('project_key','sampling');
    await choose(controls(pane),'project_action','replace');
    await saveText('project_step','starter');
    await page.reload({waitUntil:'domcontentloaded'});
    ({frame}=await readyHost(context));
    await expect((await showField(controls(pane),'project_key')).locator('input')).toHaveValue('sampling');
    await expect(field(pane,'project_step').locator('input')).toHaveValue('starter');
    await choose(controls(pane),'project_action','add');
    await saveText('project_step','data');
    await choose(controls(pane),'project_action','continue');
    await expect(field(pane,'project_step')).toHaveCount(0);
    await choose(controls(pane),'project_source','directory');
    await expect(field(pane,'project_key')).toHaveCount(0);
    await expect(await showField(controls(pane),'project_directory')).toBeVisible();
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
