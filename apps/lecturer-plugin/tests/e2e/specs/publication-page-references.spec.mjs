import {test, expect} from '@playwright/test';
import {withHost} from '../runtime.mjs';
import {initializeGraph, readyHost, call} from '../host.mjs';
import {ensureLayoutSchema} from '../schema-fixture.mjs';
import definition from '../../../config/schema.js';
import {resolveSchema, entityUuid} from '../../../src/model.js';

test('Lecture pages keep their editor while tag view rows stay native', async () => {
  await withHost(async context => {
    const {page} = context;
    let {frame} = await initializeGraph(context);
    const schema = await resolveSchema(definition);
    await frame.evaluate(() => window.logseq.updateSettings({outlineMode:'edit', nativeAuthoring:false, enableStyles:true, inlineControls:true}));
    await ensureLayoutSchema(frame, schema);
    const publicationTag = schema.tags.find(tag => tag.key === 'publication').uuid;
    const title = 'Lecture reference fixture ' + Date.now();
    const publication = await call(frame,'Editor','createPage',title,{},{createFirstBlock:false,redirect:false});
    const uuid = entityUuid(publication);
    await call(frame,'Editor','addBlockTag',uuid,publicationTag);
    await call(frame,'Editor','insertBlock',uuid,'Lecture content',{sibling:false,end:true});
    await page.reload({waitUntil:'domcontentloaded'});
    ({frame} = await readyHost(context));

    const navigate = async uuid => {
      await call(frame,'App','pushState','page',{name:uuid});
      await frame.evaluate(() => window.logseq.hideMainUI());
    };
    const row = page.locator(`.ls-table-row[blockid="${uuid}"]`);
    const header = page.locator(`.ls-page-title .ls-block[blockid="${uuid}"]`);
    const expectNativeRow = async () => {
      await expect(row.getByText(title,{exact:true})).toBeVisible();
      await expect(row.locator('.ll-outline-controls')).toHaveCount(0);
      await expect(row).toHaveCSS('border-top-width','0px');
      await expect(row).toHaveCSS('padding-top','0px');
      expect(await row.evaluate(el => getComputedStyle(el,'::before').content)).toBe('none');
    };

    // Prove styling and configuration have initialized before checking their absence.
    await navigate(uuid);
    await expect(header.locator(':scope > .ll-outline-controls')).toBeVisible();
    await expect(header).toHaveCSS('border-top-width','2px');

    await navigate(publicationTag);
    await expectNativeRow();
    await row.getByRole('button',{name:'Open',exact:true}).click();
    await expect(page.getByText('Lecture content',{exact:true})).toBeVisible();
    await expect(header.locator(':scope > .ll-outline-controls')).toBeVisible();
    await expect(header).toHaveCSS('border-top-width','2px');
    await navigate(publicationTag);
    await expectNativeRow();
  }, {name:'publication-page-references'});
});
