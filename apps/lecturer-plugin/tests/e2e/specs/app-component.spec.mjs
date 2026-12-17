import {test, expect} from '@playwright/test';
import definition from '../../../config/schema.js';
import {resolveSchema, entityUuid} from '../../../src/model.js';
import {initializeGraph, readyHost, call} from '../host.mjs';
import {withHost} from '../runtime.mjs';
import {ensureRibbonSchema} from '../schema-fixture.mjs';

test('saves a native App Component in a disposable Logseq graph', async () => {
  await withHost(async context => {
    const {page} = context;
    let {frame} = await initializeGraph(context);
    const schema = await resolveSchema(definition);
    const tag = key => schema.tags.find(item => item.key === key);
    await frame.evaluate(() => window.logseq.updateSettings({
      outlineMode:'edit', nativeAuthoring:false, enableStyles:false,
    }));
    await ensureRibbonSchema(frame, schema, ['app_component_app_id', 'app_component_id']);
    const appComponent = tag('app-component');
    if (!await call(frame, 'Editor', 'getTag', appComponent.uuid)) {
      await call(frame, 'Editor', 'createTag', 'll.' + appComponent.name, {uuid:appComponent.uuid});
    }
    await page.reload({waitUntil:'domcontentloaded'});
    ({frame} = await readyHost(context));
    const pub = await call(frame, 'Editor', 'createPage', 'App Component acceptance ' + Date.now(),
      {}, {createFirstBlock:false, redirect:false});
    const insert = async (parent, title, type) => {
      const node = await call(frame, 'Editor', 'insertBlock', entityUuid(parent), title, {sibling:false,end:true});
      if (type) await call(frame, 'Editor', 'addBlockTag', entityUuid(node), tag(type).uuid);
      return node;
    };
    await call(frame, 'Editor', 'addBlockTag', entityUuid(pub), tag('publication').uuid);
    const slide = await insert(pub, 'Architecture slide', 'slide');
    const component = await insert(slide, 'Interactive Architecture', 'app-component');
    const fallback = await insert(component, 'Static explanation');
    await call(frame, 'App', 'pushState', 'page', {name:entityUuid(pub)});
    await frame.evaluate(() => window.logseq.hideMainUI());
    const controls = page.locator(`.ls-block[blockid="${entityUuid(component)}"]`).first()
      .locator(':scope > .ll-outline-controls');
    const fields = {app_component_app_id:'llm-explainer', app_component_id:'slide-architecture'};
    for (const [key, value] of Object.entries(fields)) {
      const input = controls.locator(`[data-ll-field="${key}"] input`);
      await input.evaluate(element => { const details = element.closest('details'); if (details) details.open = true; });
      await input.fill(value);
      await input.press('Enter');
      await expect(input).toBeEnabled();
      await expect(input).toHaveValue(value);
    }
    await page.reload({waitUntil:'domcontentloaded'});
    ({frame} = await readyHost(context));
    for (const [key, value] of Object.entries(fields)) {
      await expect(controls.locator(`[data-ll-field="${key}"] input`)).toHaveValue(value);
    }
    const children = await call(frame, 'Editor', 'getBlock', entityUuid(component), {includeChildren:true});
    expect(children.children.map(entityUuid)).toContain(entityUuid(fallback));
  }, {name:'app-component'});
});
