// Screenshots of the Lecturer plugin in the isolated Logseq that holds the Demo
// graph: the toolbar button, the Setup panel, the outline and the ribbons of the
// blocks that the tour explains. Every scene names a block of the Demo graph
// source by its id, so a scene shows what a reader finds in the graph.
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { selects } from './manifest.mjs';
import { repositoryRoot } from './source.mjs';

const ribbonUi = () => import(pathToFileURL(path.join(repositoryRoot, 'apps/lecturer-plugin/tests/e2e/ribbon-ui.mjs')).href);

/**
 * The plugin scenes that are taken in the Demo graph, in the order of the tour.
 * `open` is the id of the page to open, `target` the id of the entry whose
 * ribbon is shown, `tab` the label of the ribbon tab, and `details` the titles of
 * the folded groups to open. `dark` takes the scene in Logseq's dark theme.
 *
 * A ribbon scene opens the page and scrolls to its target. It never opens a
 * block as a view of its own, because Logseq then freezes (todo.md P2).
 */
export const PLUGIN_SCENES = [
  { file: 'plugin-toolbar.png', kind: 'toolbar', scene: 'The Logseq toolbar with the Lecturer button' },
  { file: 'plugin-setup-installed.png', kind: 'panel', tab: 'setup', scene: 'Setup after the installation, with the status Up to date' },
  { file: 'plugin-start-values.png', kind: 'panel', tab: 'defaults', scene: 'The Start values tab of the Lecturer panel' },
  { file: 'dice-native.png', kind: 'outline', open: 'short-tour', target: 'short-lesson', native: true, clip: { x: 195, y: 67, width: 1000, height: 560 }, scene: 'The first question in Logseq without Lecturer styling or inline controls' },
  { file: 'dice-outline.png', kind: 'outline', open: 'short-tour', target: 'short-lesson', clip: { x: 195, y: 67, width: 1000, height: 760 }, scene: 'The first question and its child blocks in the Two dice Chapter' },
  { file: 'dice-ribbon.png', kind: 'outline', open: 'short-tour', target: 'short-lesson', edit: 'short-predict', clip: { x: 195, y: 67, width: 1000, height: 760 }, scene: 'The Slide ribbon open above the first question in the Two dice Chapter' },
  { file: 'dice-source.png', kind: 'outline', open: 'short-tour', target: 'short-histogram', scene: 'Numbered highlights show the Document fallback, Presentation group and Output Note' },
  { file: 'plugin-outline.png', kind: 'outline', open: 'tour', target: 'what', scene: 'The outline of the tour in Logseq, with type labels and set values' },
  { file: 'plugin-type-chooser.png', kind: 'inspector', open: 'tour', target: 'what-write', scene: 'The panel that Lecturer: type and properties opens for a block' },
  { file: 'dice-layout.png', kind: 'ribbon', open: 'short-tour', target: 'short-histogram', tab: 'Slide', details: ['Layout options'], scene: 'The histogram Slide ribbon with the 2:1 column ratio in Layout options' },
  { file: 'plugin-ribbon-publication.png', kind: 'ribbon', open: 'tour', target: 'tour', tab: 'Lecture', scene: 'The Lecture tab of the Lecture ribbon' },
  { file: 'plugin-ribbon-composition.png', kind: 'ribbon', open: 'tour', target: 'tour', tab: 'Composition', scene: 'The Composition tab of the Lecture ribbon, with the Apps list' },
  { file: 'plugin-ribbon-block-design.png', kind: 'ribbon', open: 'tour', target: 'what-write', tab: 'Design', scene: 'The Design tab of a Block ribbon, with a view and a tone' },
  { file: 'plugin-ribbon-slide.png', kind: 'ribbon', open: 'tour', target: 'layouts-columns', tab: 'Slide', details: ['Layout options'], scene: 'The Slide tab of a Slide ribbon, with the layout options open' },
  { file: 'plugin-ribbon-slide-dark.png', kind: 'ribbon', open: 'tour', target: 'layouts-columns', tab: 'Slide', dark: true, scene: 'The Slide tab of a Slide ribbon in the dark theme' },
  { file: 'plugin-ribbon-block-layout.png', kind: 'ribbon', open: 'tour', target: 'layouts-nested-lower', tab: 'Layout', details: ['Layout options'], scene: 'The Layout tab of a Group ribbon' },
  { file: 'plugin-ribbon-slide-design.png', kind: 'ribbon', open: 'tour', target: 'styling-colours', tab: 'Design', scene: 'The Design tab of a Slide ribbon' },
  { file: 'plugin-ribbon-table.png', kind: 'ribbon', open: 'tour', target: 'tables-first', tab: 'Table', scene: 'The Table tab of a Table block' },
  { file: 'plugin-ribbon-image.png', kind: 'ribbon', open: 'tour', target: 'media-native-picture', tab: 'Image', scene: 'The Image tab of a picture that is stored as an asset block' },
  { file: 'plugin-ribbon-code.png', kind: 'ribbon', open: 'tour', target: 'media-code-steps', tab: 'Code', scene: 'The Code tab of a code block' },
  { file: 'plugin-ribbon-animation.png', kind: 'ribbon', open: 'tour', target: 'animation-reveal', tab: 'Animation', scene: 'The Animation tab of a Slide ribbon' },
  { file: 'plugin-app-component.png', kind: 'ribbon', open: 'tour', target: 'interactive-controls-component', tab: 'App Component', scene: 'The App Component tab of an App Component block' },
  { file: 'plugin-ribbon-profile-theme.png', kind: 'ribbon', open: 'profile-demo', target: 'profile-demo', tab: 'Theme', scene: 'The Theme tab of a Design profile' },
];

const pause = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));

// Number the actual controls for the visibility walkthrough. Keep the markers
// outside the editable outline and remove them before capturing another scene.
async function captureVisibility(page, slide) {
  const [component, group, note] = slide.children.map(child =>
    page.locator(`.ls-block[blockid="${child.uuid}"]`).first());
  const labels = [component.locator('.ll-document-fallback strong'),
    group.locator(':scope > .ll-outline-controls .ll-type-label').first(),
    note.locator(':scope > .ll-outline-controls .ll-type-label').first()];
  const boxes = await Promise.all(labels.map(label => label.boundingBox()));
  // The fallback heading spans the full row. Highlight just its text.
  boxes[0] = await labels[0].evaluate(label => {
    const range = document.createRange();
    range.selectNodeContents(label);
    return range.getBoundingClientRect().toJSON();
  });
  const top = await component.boundingBox(), bottom = await note.boundingBox();
  if (!top || !bottom || boxes.some(box => !box?.width)) throw Error('Missing Logseq visibility labels.');
  const clip = { x: top.x - 62, y: top.y - 6, width: top.width + 72, height: bottom.y + bottom.height - top.y + 12 };
  await page.evaluate(boxes => {
    const layer = document.createElement('div');
    layer.id = 'demo-visibility-markers';
    boxes.forEach(({x, y, width, height}, index) => {
      const frame = document.createElement('div');
      frame.style.cssText = `position:fixed;z-index:9999;left:${x-8}px;top:${y-1}px;width:${width+16}px;height:${height+2}px;outline:3px solid #08736b;border-radius:4px;pointer-events:none`;
      const number = document.createElement('span');
      number.textContent = String(index + 1);
      number.style.cssText = 'position:absolute;right:calc(100% + 9px);top:50%;transform:translateY(-50%);width:40px;text-align:center;border-radius:50%;font:bold 26px/40px sans-serif;background:#08736b;color:white';
      frame.append(number);
      layer.append(frame);
    });
    document.body.append(layer);
  }, boxes);
  try { return await page.screenshot({clip}); }
  finally { await page.evaluate(() => document.getElementById('demo-visibility-markers').remove()); }
}

/** Switches Logseq to the light or the dark theme and returns the theme that is then in use. */
async function setTheme(page, mode) {
  const current = () => page.evaluate(() => document.documentElement.dataset.theme || (document.documentElement.classList.contains('dark') ? 'dark' : 'light'));
  if (await current() !== mode) await page.evaluate(wanted => window.logseq.api.set_theme_mode(wanted), mode);
  for (let attempt = 0; attempt < 20 && await current() !== mode; attempt += 1) await pause(150);
  return current();
}

/**
 * Takes the plugin scenes in the open Demo graph and returns
 * `[{file, scene, surface: 'plugin', data}]`. `source` is the loaded Demo graph
 * source; `only` limits the run to the scenes whose file name contains it;
 * `into` is a list that receives each scene as soon as it is taken.
 */
export async function capturePlugin(host, source, { only = null, log = () => {}, into = [], failure = null } = {}) {
  const { frame, window: page, call } = host;
  const { openTab } = await ribbonUi();
  // Outside a test runner Playwright waits without a limit; a scene that cannot be brought up must fail.
  page.setDefaultTimeout(30_000);
  const uuidOf = id => {
    const node = source.byId.get(id);
    if (!node) throw new Error(`The scene names the entry "${id}", which the Demo graph source does not contain.`);
    return node.uuid;
  };
  const isPage = id => Boolean(source.byId.get(id)?.isPage);
  const scenes = PLUGIN_SCENES.filter(scene => selects(only, scene.file));
  // The caller's list receives each scene as it is taken, so a later failure loses none.
  const captures = into;
  const settle = async () => { await page.mouse.move(2, 400); await pause(500); };
  // Logseq's database answers nothing else while it loads a long page, and the plugin
  // gives up a read after eight seconds without repeating it (todo.md P6). A scene
  // therefore goes on only when a small query is answered at once.
  const idle = async () => {
    for (let quick = 0, tries = 0; quick < 2 && tries < 120; tries += 1) {
      const took = await frame.evaluate(async () => {
        const started = performance.now();
        await window.logseq.DB.datascriptQuery('[:find ?e :where [?e :db/ident :logseq.class/Tag]]');
        return performance.now() - started;
      }).catch(() => Infinity);
      quick = took < 400 ? quick + 1 : 0;
      await pause(500);
    }
  };
  const open = async id => {
    await call('App', 'pushState', 'page', { name: uuidOf(id) });
    await pause(1200);
    await idle();
  };
  const setOutlineMode = mode => frame.evaluate(value => { window.logseq.updateSettings({ outlineMode: value }); }, mode);
  let opened = null;
  // Logseq renders a long page in parts and drops the parts that leave the window,
  // so a block is found by scrolling: first on from here, then once from the top.
  const reveal = async (block, scene) => {
    const step = () => page.evaluate(() => { const main = document.querySelector('#main-content-container'); const before = main.scrollTop; main.scrollTop = before + Math.round(main.clientHeight * 0.7); return main.scrollTop > before; });
    // A busy Logseq, for example after a first build, draws an opened page late; the
    // search begins when the page has blocks and is repeated before it gives up.
    for (let round = 1; round <= 3 && !await block.count(); round += 1) {
      await page.locator('#main-content-container .ls-block[blockid]').first().waitFor({ state: 'attached', timeout: 120_000 }).catch(() => {});
      for (const fromTop of [false, true]) {
        if (await block.count()) break;
        if (fromTop) { await page.evaluate(() => { document.querySelector('#main-content-container').scrollTop = 0; }); await pause(800); }
        let still = 0;
        for (let moves = 0; moves < 600 && still < 6 && !await block.count(); moves += 1) {
          still = await step() ? 0 : still + 1;
          await pause(still ? 500 : 180);
        }
      }
      if (!await block.count() && round < 3) { log(`  ${scene.file}: "${scene.target}" is not on the page yet; searching again`); await pause(10_000); }
    }
    if (!await block.count()) throw new Error(`${scene.file}: the page "${scene.open}" does not show the entry "${scene.target}".`);
  };
  const outlineBefore = await frame.evaluate(() => ({
    inlineControls: window.logseq.settings?.inlineControls ?? true,
    enableStyles: window.logseq.settings?.enableStyles ?? true,
  }));
  const appearance = settings => frame.evaluate(values => window.logseq.updateSettings(values), settings);
  const compareControls = scenes.some(scene => scene.open === 'short-tour');
  const before = await frame.evaluate(() => window.logseq.settings?.outlineMode ?? 'auto');
  // An error that the plugin reports while the scenes run explains a scene that does not come up.
  const reported = new Set();
  const onConsole = message => {
    const text = message.type() === 'error' ? message.text() : '';
    if (!text.includes('Lecturer') || reported.has(text)) return;
    reported.add(text);
    log(`Logseq console: ${text.replace(/\s+/g, ' ').slice(0, 600)}`);
  };
  page.on('console', onConsole);
  try {
    // After Logseq has opened the graph, the plugin needs a while until it shows its
    // controls; the scenes begin once the first block of the tour has them.
    if (scenes.some(scene => scene.open === 'tour')) {
      await setTheme(page, 'light');
      await frame.evaluate(() => window.logseq.hideMainUI());
      await setOutlineMode('auto');
      await open('tour'); opened = 'tour';
      await page.locator('.ls-block[blockid] > .ll-outline-controls').first().waitFor({ state: 'attached', timeout: 300_000 });
    }
    for (const scene of scenes) {
      log(`Scene ${scene.file}`);
      const theme = await setTheme(page, scene.dark ? 'dark' : 'light');
      if (theme !== (scene.dark ? 'dark' : 'light')) throw new Error(`Logseq did not switch to the ${scene.dark ? 'dark' : 'light'} theme for ${scene.file}.`);
      let data;
      if (scene.open === 'short-tour') {
        await appearance({ inlineControls: !scene.native, enableStyles: !scene.native });
      }
      if (scene.kind === 'toolbar') {
        await frame.evaluate(() => window.logseq.hideMainUI());
        await open('tour'); opened = null;
        const button = page.locator('a.button[aria-label="Lecturer"]').first();
        await button.waitFor({ state: 'visible', timeout: 30_000 });
        await settle();
        const box = await button.boundingBox();
        const viewport = await page.evaluate(() => ({ width: innerWidth, height: innerHeight }));
        const x = Math.max(0, Math.round(box.x - 330));
        data = await page.screenshot({ clip: { x, y: 0, width: viewport.width - x, height: Math.round(box.y + box.height + 14) } });
      } else if (scene.kind === 'panel') {
        await open('tour'); opened = null;
        await frame.evaluate(() => window.logseq.showMainUI());
        await frame.locator(`#tab-${scene.tab}`).click();
        if (scene.tab === 'setup') await frame.waitForFunction(() => /Up to date/.test(document.getElementById('setup-status-title')?.textContent ?? ''), undefined, { timeout: 60_000 });
        else await frame.locator(`#${scene.tab}`).waitFor({ state: 'visible', timeout: 30_000 });
        // The line beside "Operation report" repeats the latest message. After a start
        // with a large graph that is the failed read of todo.md P7; the scene shows the
        // panel as it is after "Clear history".
        if (/did not respond|failed/i.test(await frame.locator('#report-latest').innerText().catch(() => ''))) {
          log(`  ${scene.file}: the operation report shows "${(await frame.locator('#report-latest').innerText()).slice(0, 120)}"; clearing the history`);
          await frame.locator('#toggle-report').click();
          await frame.locator('#clear-report').click();
          await pause(300);
          if (await frame.locator('#toggle-report').getAttribute('aria-expanded') === 'true') await frame.locator('#toggle-report').click();
        }
        await pause(1500);
        await settle();
        data = await page.screenshot();
        await frame.locator('#tab-setup').click();
        await frame.evaluate(() => window.logseq.hideMainUI());
      } else if (scene.kind === 'outline') {
        await frame.evaluate(() => window.logseq.hideMainUI());
        await setOutlineMode('auto');
        await open(scene.open); opened = null;
        await page.locator('.ls-block[blockid]').first().waitFor({ timeout: 30_000 });
        // The page begins with the Lecture's own values; the scene begins at the first Chapter.
        const block = page.locator(`.ls-block[blockid="${uuidOf(scene.target)}"]`).first();
        await reveal(block, scene);
        if (scene.open === 'short-tour') {
          // Wait for this Slide, not a reference elsewhere on the long page.
          const slide = scene.target === 'short-lesson' ? 'short-predict' : scene.target;
          const reference = page.locator(`.ls-block[blockid="${uuidOf(slide)}"] > .ll-outline-controls .ll-slide-reference`).first();
          await reference.waitFor({ state: scene.native ? 'hidden' : 'visible', timeout: 120_000 });
          await pause(1500);
          if (scene.edit) {
            const controls = page.locator(`.ls-block[blockid="${uuidOf(scene.edit)}"] > .ll-outline-controls`).first();
            if (await controls.getAttribute('data-ll-mode') !== 'edit') await controls.locator('.ll-mode-button').click();
            await openTab(controls, controls.locator('[data-ll-tab]').filter({ hasText: /^Slide\b/ }).first());
          }
        }
        for (let attempt = 0; attempt < 4; attempt += 1) {
          const top = (await block.boundingBox()).y;
          if (Math.abs(top - 70) < 4) break;
          await page.evaluate(delta => { document.querySelector('#main-content-container').scrollTop += delta; }, top - 70);
          await pause(600);
        }
        // The Slide references S1, S2, … are drawn after the controls themselves.
        if (!scene.native) await page.locator('.ll-slide-reference').first().waitFor({ state: 'visible', timeout: 120_000 });
        await pause(2500);
        await settle();
        data = scene.file === 'dice-source.png'
          ? await captureVisibility(page, source.byId.get(scene.target))
          : await page.screenshot({ clip: scene.clip });
      } else if (scene.kind === 'inspector') {
        await frame.evaluate(() => window.logseq.hideMainUI());
        await setOutlineMode('auto');
        if (opened !== scene.open) { await open(scene.open); opened = scene.open; }
        const block = page.locator(`.ls-block[blockid="${uuidOf(scene.target)}"]`).first();
        await reveal(block, scene);
        await block.scrollIntoViewIfNeeded();
        // The block menu opens with a right click on the bullet.
        await block.locator('.bullet-container').first().click({ button: 'right' });
        await page.getByText('Lecturer: type and properties', { exact: true }).first().click();
        await frame.locator('#inspector').waitFor({ state: 'visible', timeout: 30_000 });
        await pause(2000);
        await settle();
        data = await page.screenshot();
        await frame.locator('#tab-setup').click().catch(() => {});
        await frame.evaluate(() => window.logseq.hideMainUI());
        opened = null;
      } else {
        await frame.evaluate(() => window.logseq.hideMainUI());
        await setOutlineMode('auto');
        if (opened !== scene.open) { await open(scene.open); opened = scene.open; }
        const uuid = uuidOf(scene.target);
        const block = isPage(scene.target) ? page.locator(`.ls-page-title .ls-block[blockid="${uuid}"]`).first() : page.locator(`.ls-block[blockid="${uuid}"]`).first();
        await reveal(block, scene);
        const controls = block.locator(':scope > .ll-outline-controls');
        // The plugin draws its controls some time after Logseq has drawn the block, and
        // now and then not before the page is opened again.
        // The block is brought below Logseq's bar: a block that Logseq holds outside the
        // window is not always one that the plugin has given its controls.
        const intoView = async () => {
          const top = (await block.boundingBox())?.y;
          if (top === undefined) return;
          await page.evaluate(delta => { document.querySelector('#main-content-container').scrollTop += delta; }, top - 120);
          await pause(600);
        };
        for (let attempt = 1; ; attempt += 1) {
          await intoView();
          await idle();
          // An untyped content block, a picture or code, has controls only while it is
          // the active block; pressing the pointer on the block makes it active.
          if (!await controls.waitFor({ state: 'visible', timeout: 4_000 }).then(() => true, () => false)) await block.locator('.block-main-container').first().dispatchEvent('pointerdown').catch(() => {});
          if (await controls.waitFor({ state: 'visible', timeout: 30_000 }).then(() => true, () => false)) break;
          if (attempt === 5) {
            const found = await block.evaluate(element => { const box = element.getBoundingClientRect(), own = element.querySelector(':scope > .ll-outline-controls'); return { top: Math.round(box.top), height: Math.round(box.height), classes: element.className, children: element.children.length, controls: own ? { hidden: own.hidden, display: getComputedStyle(own).display, mode: own.dataset.llMode ?? null } : null, controlsOnPage: document.querySelectorAll('.ll-outline-controls').length }; }).catch(error => String(error));
            throw new Error(`${scene.file}: the block "${scene.target}" did not get its Lecturer controls. Found: ${JSON.stringify(found)}`);
          }
          // The plugin keeps what it read about a block, also when the read of the
          // block's parent failed while Logseq was busy, and then shows no controls
          // (todo.md P7). Switching its setting "showLabels" off and on again makes it
          // forget what it kept and read the blocks of the window once more.
          log(`  ${scene.file}: no controls yet; asking the plugin to read the blocks again`);
          const labels = await frame.evaluate(() => window.logseq.settings?.showLabels !== false);
          await frame.evaluate(value => { window.logseq.updateSettings({ showLabels: value }); }, !labels);
          await pause(1200);
          await frame.evaluate(value => { window.logseq.updateSettings({ showLabels: value }); }, labels);
          await pause(1500);
        }
        // The pencil of the block opens its Lecturer editor, as an author opens it.
        if (await controls.getAttribute('data-ll-mode') !== 'edit') {
          // An untyped content block shows its formatting button only while it is the
          // active block; pressing the pointer on the block makes it active.
          if (!await controls.locator('.ll-mode-button').isVisible()) {
            await block.locator('.block-main-container').first().dispatchEvent('pointerdown');
            await controls.locator('.ll-mode-button').waitFor({ state: 'visible', timeout: 10_000 });
          }
          await controls.locator('.ll-mode-button').click();
        }
        await controls.locator('[data-ll-tab]').first().waitFor({ timeout: 30_000 });
        if (scene.tab) {
          const tab = controls.locator('[data-ll-tab]').filter({ hasText: new RegExp(`^\\s*${scene.tab}\\b`) }).first();
          if (!await tab.count()) throw new Error(`${scene.file}: the ribbon of "${scene.target}" has no tab "${scene.tab}"; it has ${(await controls.locator('[data-ll-tab]').allInnerTexts()).join(', ')}.`);
          await openTab(controls, tab);
        }
        for (const title of scene.details ?? []) {
          const details = controls.locator('details').filter({ has: page.locator('summary', { hasText: title }) }).first();
          if (!await details.count()) throw new Error(`${scene.file}: the tab has no group "${title}".`);
          if (!await details.evaluate(element => element.open)) await details.locator('summary').click();
        }
        await pause(500);
        // Logseq's own bar covers the top of the window; the ribbon goes below it.
        for (let attempt = 0; attempt < 3; attempt += 1) {
          const top = (await controls.boundingBox()).y;
          if (Math.abs(top - 80) < 4) break;
          await page.evaluate(delta => { document.querySelector('#main-content-container').scrollTop += delta; }, top - 80);
          await pause(300);
        }
        await settle();
        const box = await controls.boundingBox();
        // An open group may reach beyond the ribbon; the picture takes it in.
        for (const title of scene.details ?? []) {
          const panel = await controls.locator('details').filter({ has: page.locator('summary', { hasText: title }) }).first().locator(':scope > :not(summary)').first().boundingBox().catch(() => null);
          if (!panel) continue;
          const right = Math.max(box.x + box.width, panel.x + panel.width), low = Math.max(box.y + box.height, panel.y + panel.height);
          box.x = Math.min(box.x, panel.x); box.width = right - box.x; box.height = low - box.y;
        }
        const title = await block.locator(':scope > .block-main-container, :scope > div > .block-main-container').first().boundingBox().catch(() => null);
        const viewport = await page.evaluate(() => ({ width: innerWidth, height: innerHeight }));
        const margin = 12;
        const bottom = Math.max(box.y + box.height, title ? title.y + title.height : 0);
        // The block may show a line of its own above the controls, such as its place in the parent's layout.
        const blockTop = isPage(scene.target) ? box.y : Math.min(box.y, (await block.boundingBox()).y);
        // No margin above and below: it would show half a line of the neighbouring blocks.
        const clip = { x: Math.max(0, Math.floor(box.x - margin)), y: Math.max(0, Math.floor(blockTop - 2)) };
        clip.width = Math.min(viewport.width - clip.x, Math.ceil(box.width + 2 * margin));
        clip.height = Math.min(viewport.height - clip.y, Math.ceil(bottom - clip.y + 2));
        data = await page.screenshot({ clip });
        // Close the editor again, so the next scene finds the outline as an author finds it.
        await controls.locator('.ll-mode-button').click().catch(() => {});
        await pause(300);
      }
      captures.push({ file: scene.file, scene: scene.scene, surface: 'plugin', data });
    }
  } catch (error) {
    // The window at the moment of the failure tells what the scene did not find.
    if (failure) {
      const data = await page.screenshot().catch(() => null);
      if (data) { await fs.mkdir(path.dirname(failure), { recursive: true }); await fs.writeFile(failure, data); log(`  The window at the failure is in ${failure}.`); }
    }
    throw error;
  } finally {
    page.off('console', onConsole);
    await setTheme(page, 'light').catch(() => {});
    if (compareControls) await appearance(outlineBefore).catch(() => {});
    await setOutlineMode(before).catch(() => {});
    await frame.evaluate(() => window.logseq.hideMainUI()).catch(() => {});
  }
  return captures;
}
