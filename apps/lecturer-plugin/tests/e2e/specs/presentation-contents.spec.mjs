import {test, expect, chromium} from '@playwright/test';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import fs from 'node:fs/promises';
import path from 'node:path';
import {withHost, outputRoot} from '../runtime.mjs';
import {initializeGraph, readyHost, call} from '../host.mjs';
import {ensureRibbonSchema} from '../schema-fixture.mjs';
import {showField, choose as chooseIn} from '../ribbon-ui.mjs';
import {serveDirectory} from '../../../../lecturer-app/tests/e2e/serve-directory.mjs';
import definition from '../../../config/schema.js';
import {resolveSchema, entityUuid, entityId, referenceIds, attr} from '../../../src/model.js';

const exec = promisify(execFile);

test('Presentation contents survive native editing and navigate the installed export', async () => {
  test.setTimeout(360_000);
  await withHost(async context => {
    const {page} = context;
    let ready = await initializeGraph(context);
    let frame = ready.frame;
    const schema = await resolveSchema(definition);
    const tag = key => schema.tags.find(value => value.key === key);
    const field = key => schema.properties.find(value => value.key === key);
    await frame.evaluate(() => window.logseq.updateSettings({outlineMode:'edit', nativeAuthoring:false, enableStyles:false, showSlideReferences:true}));
    for (const key of ['chapter', 'contents', 'design-profile']) {
      if (!await call(frame, 'Editor', 'getTag', tag(key).uuid)) {
        await call(frame, 'Editor', 'createTag', 'll.' + tag(key).name, {uuid:tag(key).uuid});
      }
    }
    await ensureRibbonSchema(frame, schema, [
      'chapter_start_mode', 'chapter_start_layout', 'chapter_start_highlight', 'document_contents',
      'chapter_start_roadmap_heading', 'chapter_start_chapter_contents_heading',
      'presentation_contents_mode', 'presentation_contents_layout', 'presentation_contents_highlight',
      'presentation_contents_roadmap_heading', 'presentation_contents_chapter_contents_heading',
      'contents_outputs', 'include_in_toc', 'design_profile',
    ]);
    await page.reload({waitUntil:'domcontentloaded'});
    ready = await readyHost(context);
    frame = ready.frame;
    const workspace = await call(frame, 'Editor', 'createPage', 'Roadmap procedure ' + Date.now(), {}, {
      createFirstBlock:false, redirect:false,
    });
    const insert = async (parent, title, kind) => {
      const row = await call(frame, 'Editor', 'insertBlock', entityUuid(parent), title, {sibling:false, end:true});
      await call(frame, 'Editor', 'addBlockTag', entityUuid(row), tag(kind).uuid);
      return row;
    };
    const publication = await insert(workspace, 'Orientation example', 'publication');
    const intro = await insert(publication, 'Introduction', 'chapter');
    const methods = await insert(publication, 'Methods', 'chapter');
    const results = await insert(publication, 'Results', 'chapter');
    await insert(intro, 'Opening Slide', 'slide');
    const firstMethods = await insert(methods, 'Demonstration Slide', 'slide');
    await insert(methods, 'Methods Details', 'slide');
    await insert(results, 'Results Slide', 'slide');
    const placed = await insert(firstMethods, 'Placed lists', 'contents');
    await call(frame, 'App', 'pushState', 'page', {name:entityUuid(workspace)});
    await frame.evaluate(() => window.logseq.hideMainUI());

    const controls = row => page.locator(`.ls-block[blockid="${entityUuid(row)}"]`).first().locator(':scope > .ll-outline-controls');
    const badge = row => controls(row).locator('.ll-slide-reference');
    // Contents fields live in different tabs per type; the helper opens the field's own tab.
    const openContents = async row => {
      await controls(row).locator('[data-ll-tab]').first().waitFor();
    };
    const select = (row,key) => controls(row).locator(`[data-ll-field=${key}] select`);
    const choose = async (row,key,value) => {
      const control = select(row,key);
      await chooseIn(controls(row),key,value);
      await expect(control).toBeEnabled();
      await expect(control).toHaveValue(value);
    };
    const nativeValue = async (row,key) => {
      const property = await call(frame, 'Editor', 'getProperty', field(key).apiKey);
      const rows = await call(frame, 'DB', 'datascriptQuery',
        `[:find (pull ?e [*]) :in $ :where [?e :block/uuid #uuid "${entityUuid(row)}"]]`);
      return attr(rows[0][0], property.ident ?? attr(property,'db/ident'));
    };
    const heading = (row,key) => controls(row).locator(`[data-ll-field=${key}] input`);
    const savedHeading = async (row,key) => {
      const raw = await nativeValue(row,key);
      if (raw == null || typeof raw === 'string') return raw ?? null;
      const rows = await call(frame, 'DB', 'datascriptQuery',
        `[:find (pull ?e [*]) :in $ :where [(ground ${entityId(raw)}) ?e]]`);
      return attr(rows[0][0],'logseq.property/value') ?? attr(rows[0][0],'block/title');
    };
    const nameList = async (row,key,text) => {
      await showField(controls(row),key);
      const field = heading(row,key);
      await field.fill(text);
      await field.press('Enter');
      await expect.poll(() => savedHeading(row,key)).toBe(text.trim() || null);
    };

    const profile = await call(frame,'Editor','createPage','Reference profile '+Date.now(),{},
      {createFirstBlock:false,redirect:false});
    await call(frame,'Editor','addBlockTag',entityUuid(profile),tag('design-profile').uuid);
    const mode = field('chapter_start_mode');
    const roadmapChoice = await call(frame,'Editor','getBlock',mode.choices.find(c=>c.key==='roadmap').uuid);
    await call(frame,'Editor','upsertBlockProperty',entityUuid(profile),mode.apiKey,entityId(roadmapChoice),{reset:true,entityId:true});
    await call(frame,'Editor','upsertBlockProperty',entityUuid(publication),field('design_profile').apiKey,entityId(profile),{reset:true,entityId:true});
    await expect(badge(methods)).toHaveText('Chapter-start slide · S3');
    await call(frame,'Editor','removeBlockTag',entityUuid(profile),tag('design-profile').uuid);
    await expect(badge(methods)).toHaveText('Chapter-start slide');
    await expect(badge(methods)).toHaveAttribute('aria-description',/Design profile/);
    await expect(badge(firstMethods)).toHaveText('S2');
    await call(frame,'Editor','addBlockTag',entityUuid(profile),tag('design-profile').uuid);
    await expect(badge(methods)).toHaveText('Chapter-start slide · S3');
    await call(frame,'Editor','removeBlockProperty',entityUuid(publication),field('design_profile').apiKey);
    await expect(badge(methods)).toHaveCount(0);

    await openContents(publication);
    await choose(publication,'document_contents','true');
    await choose(publication,'chapter_start_mode','both');
    await expect(badge(methods)).toHaveText('Chapter-start slide · S3');
    await expect(badge(firstMethods)).toHaveText('S4');
    await nameList(publication,'chapter_start_roadmap_heading','Course roadmap');
    await nameList(publication,'chapter_start_chapter_contents_heading','In this chapter');
    const choice = await call(frame, 'Editor', 'getBlock', field('chapter_start_mode').choices.find(c => c.key === 'both').uuid);
    await expect.poll(async () => referenceIds(await nativeValue(publication,'chapter_start_mode'))).toContain(entityId(choice));
    await openContents(methods);
    await choose(methods,'chapter_start_mode','off');
    await expect(badge(methods)).toHaveCount(0);
    await expect(badge(firstMethods)).toHaveText('S3');
    await expect(controls(methods).locator('[data-ll-field=chapter_start_mode]')).toHaveAttribute('data-ll-value-state','set');
    await choose(methods,'chapter_start_mode','');
    await expect.poll(async () => referenceIds(await nativeValue(methods,'chapter_start_mode'))).toEqual([]);
    await openContents(results);
    await choose(results,'chapter_start_mode','off');
    await openContents(firstMethods);
    await choose(firstMethods,'include_in_toc','false');
    await openContents(placed);
    await choose(placed,'contents_outputs','presentation');
    await choose(placed,'presentation_contents_mode','both');
    await nameList(placed,'presentation_contents_roadmap_heading','Methods roadmap');
    await nameList(placed,'presentation_contents_chapter_contents_heading','Methods agenda');
    await choose(placed,'presentation_contents_layout','stacked');
    await choose(placed,'presentation_contents_mode','roadmap');
    await expect(select(placed,'presentation_contents_layout')).toHaveCount(0);
    await expect(heading(placed,'presentation_contents_chapter_contents_heading')).toHaveCount(0);
    await expect(badge(methods)).toHaveText('Chapter-start slide · S3');
    await choose(placed,'presentation_contents_mode','both');
    await expect(badge(methods)).toHaveCount(0);
    await expect(badge(firstMethods)).toHaveText('S3');
    await expect(select(placed,'presentation_contents_layout')).toHaveValue('stacked');
    await expect(heading(placed,'presentation_contents_chapter_contents_heading')).toHaveValue('Methods agenda');
    await nameList(placed,'presentation_contents_chapter_contents_heading','   ');
    await choose(placed,'presentation_contents_layout','side-by-side');
    await expect.poll(() => nativeValue(publication,'document_contents')).toBe(true);

    const hidden = await insert(intro,'Document-only Slide','slide');
    const visibility = field('visibility');
    const documentChoice = await call(frame,'Editor','getBlock',visibility.choices.find(c=>c.key==='document').uuid);
    await call(frame,'Editor','upsertBlockProperty',entityUuid(hidden),visibility.apiKey,entityId(documentChoice),{reset:true,entityId:true});
    await expect(badge(hidden)).toHaveText('S3');
    await expect(badge(firstMethods)).toHaveText('S4');
    const beforeToggle = await nativeValue(hidden,'visibility');
    await frame.evaluate(() => window.logseq.updateSettings({showSlideReferences:false}));
    await expect(page.locator('.ll-slide-reference')).toHaveCount(0);
    expect(await nativeValue(hidden,'visibility')).toEqual(beforeToggle);
    await frame.evaluate(() => window.logseq.updateSettings({showSlideReferences:true}));
    await expect(badge(firstMethods)).toHaveAttribute('aria-label','Slide reference 4');

    if (!process.env.LECTURER_CONTEXT_INSTALLED) {
      test.info().annotations.push({type:'scope', description:'Installed export requires LECTURER_CONTEXT_INSTALLED.'});
      return;
    }
    await page.evaluate(() => window.apis.doAction(['server/do', 'start']));
    await expect.poll(async () => {
      const response = await fetch(context.config.api.url, {
        method:'POST',
        headers:{'Content-Type':'application/json', Authorization:'Bearer ' + context.config.api.token},
        body:JSON.stringify({method:'logseq.App.getAppInfo', args:[]}),
      }).catch(() => null);
      return response?.ok ?? false;
    }).toBe(true);
    const artifactRoot = await fs.mkdtemp(path.join(outputRoot,'roadmap-export-'));
    const exportPublication = async (probe = null, options = {}) => {
      const child = exec(process.env.LECTURER_CONTEXT_PYTHON, ['-I', path.resolve('installed-export.py')], {
        cwd:process.cwd(), timeout:120_000, maxBuffer:4*1024*1024,
      });
      child.child.stdin.end(JSON.stringify({
        installed_site:process.env.LECTURER_CONTEXT_INSTALLED, api:context.config.api,
        graph:ready.nativeGraphUuid, publication:entityUuid(publication), artifact_root:artifactRoot, probe, ...options,
      }));
      return JSON.parse((await child).stdout);
    };
    const referenceProbe = await exportPublication({slide:entityUuid(firstMethods)});
    expect(referenceProbe).toEqual({presentation:{reference:'S4',node:entityUuid(firstMethods)},
      document:{reference:'S4',node:entityUuid(firstMethods)}});
    const result = await exportPublication();
    const pdf = path.join(result.directory, result.targets.document.entrypoint);
    const extracted = (await exec('pdftotext',['-layout',pdf,'-'])).stdout;
    expect(extracted).toContain('Contents');
    expect(extracted).toContain('Demonstration Slide');
    expect(extracted).not.toContain('Presentation roadmap');
    expect(extracted).not.toContain('Course roadmap');
    expect(extracted).not.toContain('In this chapter');
    const pointer = path.resolve(result.directory,'../../current.json');
    const committed = await fs.readFile(pointer);

    const server = await serveDirectory(path.join(result.directory,'presentation'));
    const browser = await chromium.launch({headless:true, args:['--no-sandbox']});
    try {
      const deck = await browser.newPage({viewport:{width:1440,height:1000}});
      await deck.goto(server.url+'/index.html');
      await deck.waitForFunction(() => window.LecturerDeck?.isReady());
      await expect(deck.locator('.pub-generated-slide .pub-toc-lists')).toHaveCount(1);
      const roadmap = deck.locator('section.present nav[aria-label="Course roadmap"]');
      await expect(roadmap.locator('a')).toHaveText(['Introduction','Methods','Results']);
      await expect(roadmap.getByRole('link',{name:'Introduction'})).toHaveAttribute('aria-current','location');
      await roadmap.getByRole('link',{name:'Methods'}).click();
      await expect(deck.locator('[data-template-page]')).toHaveText('3 / 5');
      const placedLists = deck.locator('section.present .pub-toc-lists');
      const methodsRoadmap = placedLists.getByRole('navigation',{name:'Methods roadmap'});
      await expect(methodsRoadmap.getByRole('link',{name:'Methods'})).toHaveAttribute('aria-current','location');
      const chapterContents = placedLists.getByRole('navigation',{name:'In this chapter'});
      await expect(chapterContents.getByRole('link')).toHaveText(['Methods Details']);
      await chapterContents.getByRole('link').focus();
      await deck.keyboard.press('Enter');
      await expect(deck.locator('section.present')).toContainText('Methods Details');
      await deck.goBack();
      await expect(methodsRoadmap).toBeVisible();
      await deck.goForward();
      await expect(deck.locator('section.present')).toContainText('Methods Details');

      const external = await insert(workspace,'Desktop-only opening','publication');
      const externalChapter = await insert(external,'External defaults','chapter');
      const externalSlide = await insert(externalChapter,'First authored Slide','slide');
      await expect(badge(externalChapter)).toHaveCount(0);
      await expect(badge(externalSlide)).toHaveText('S1');
      const presetRoot = await fs.mkdtemp(path.join(outputRoot,'reference-preset-'));
      const presetPath = path.join(presetRoot,'presets','reference-override');
      await fs.mkdir(presetPath,{recursive:true});
      await fs.writeFile(path.join(presetPath,'manifest.yaml'),
        'id: reference-override\ntype: preset\ntemplate: suite-default\nauthoring-defaults:\n  chapter_start_mode: roadmap\n');
      const override = await exportPublication(null, {publication:entityUuid(external), targets:'presentation',
        preset:'reference-override', theme_catalog:presetRoot});
      const overrideServer = await serveDirectory(path.join(override.directory,'presentation'));
      try {
        await deck.goto(overrideServer.url+'/index.html');
        await deck.waitForFunction(() => window.LecturerDeck?.isReady());
        await deck.locator('section.present').getByRole('link',{name:'External defaults'}).click();
        await expect(deck.locator('[data-template-page]')).toHaveText('2 / 2');
        await expect(badge(externalSlide)).toHaveText('S1');
      } finally {
        await overrideServer.close();
      }
    } finally {
      await browser.close();
      await server.close();
    }

    const invalid = await insert(publication, 'Invalid opening', 'contents');
    await openContents(invalid);
    await choose(invalid,'presentation_contents_mode','both');
    const failed = exportPublication();
    await expect(failed).rejects.toThrow('PRESENTATION_CONTENTS_CHAPTER_REQUIRED');
    await expect(failed).rejects.toMatchObject({stderr:expect.stringContaining(entityUuid(invalid))});
    expect(await fs.readFile(pointer)).toEqual(committed);
  }, {name:'presentation-contents', server:true});
});
