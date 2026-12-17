// The Theme tokens of Suite Default (change declare-theme-tokens): requirement
// "Offer Slide text size, Slide inset and a second accent as Theme tokens of
// Suite Default" of neutral-default-theme. Decks come from
// scripts/theme_tokens_fixture.py: the real catalog, composition resolver,
// materializer and PresentationRenderer over template-modules, with Themes that
// set tokens in their manifests.
import {test,expect,chromium} from '@playwright/test';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import {root} from '../runtime.mjs';
import {serveDirectory} from '../serve-directory.mjs';

const VARIANTS = ['default', 'larger', 'wider', 'marked', 'own-base'];
let browser, output;
const servers = {};

test.beforeAll(async ({}, info) => {
 test.setTimeout(180000);
 output = info.outputPath('decks');
 execFileSync(path.join(root, '.venv/bin/python'), ['-I', 'scripts/theme_tokens_fixture.py', output], {cwd: root});
 browser = await chromium.launch({executablePath: process.env.LECTURER_TEST_CHROMIUM || chromium.executablePath(), args: ['--no-sandbox']});
 for (const variant of VARIANTS) servers[variant] = await serveDirectory(path.join(output, variant));
});

test.afterAll(async () => {
 await browser?.close();
 for (const server of Object.values(servers)) await server.close();
});

async function open(variant) {
 const page = await browser.newPage({viewport: {width: 1280, height: 720}});
 const errors = [];
 page.on('pageerror', error => errors.push(error.message));
 await page.goto(servers[variant].url + '/index.html', {waitUntil: 'networkidle'});
 await page.waitForFunction(() => window.LecturerDeck?.isReady());
 page.errors = errors;
 return page;
}

/** Shows the first Slide that contains `selector` and returns it. */
async function show(page, selector) {
 await page.evaluate(async selector => {
  const index = LecturerDeck.getSlides().findIndex(slide => slide.querySelector(selector));
  if (index < 0) throw new Error('No Slide with ' + selector);
  LecturerDeck.slide(index);
  const frame = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  await frame(); await new Promise(resolve => setTimeout(resolve, 250)); await frame();
 }, selector);
 return page.locator('section.present');
}

const rgb = hex => `rgb(${[1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`;
const px = value => parseFloat(value);
const style = (locator, property, pseudo = null) =>
 locator.evaluate((element, [property, pseudo]) => getComputedStyle(element, pseudo)[property], [property, pseudo]);

const STANDARD = '.pub-slide-standard .pub-view-card';
const RULE = '.pub-slide-title-page:not([data-title-style="banner"]) > .title-banner';
const HIGHLIGHT = '.pub-toc-list a[aria-current="location"]';

/** Text sizes and the Card's padding, in canvas pixels. */
async function sizes(variant) {
 const page = await open(variant);
 const slide = await show(page, STANDARD);
 const result = {
  paragraph: px(await style(slide.locator('.pub-body').first(), 'fontSize')),
  title: px(await style(slide.locator('.pub-slide-title'), 'fontSize')),
  card: px(await style(slide.locator('.pub-view-card'), 'paddingLeft')) / px(await style(slide.locator('.pub-view-card'), 'fontSize')),
 };
 expect(page.errors).toEqual([]);
 await page.close();
 return result;
}

test('Present with larger text', async () => {
 const larger = await sizes('larger');
 const standard = await sizes('default');
 expect(larger.paragraph).toBeCloseTo(40, 1);
 expect(larger.title).toBeCloseTo(64, 1);
 expect(larger.card).toBeCloseTo(standard.card, 3);
});

test('Present with a wider inset', async () => {
 const page = await open('wider');
 const slide = await show(page, STANDARD);
 const section = await slide.boundingBox();
 const scale = section.width / 1600;
 const title = await slide.locator('.pub-slide-title').boundingBox();
 const date = await page.locator('[data-template-footer] .left').boundingBox();
 expect((title.x - section.x) / scale).toBeCloseTo(84, 0);
 expect(Math.abs(date.x - title.x)).toBeLessThanOrEqual(1);
 expect(px(await style(slide, 'paddingTop'))).toBeCloseTo(60, 1);
 await page.close();
});

test('Mark with a second accent', async () => {
 const page = await open('marked');
 const title = await show(page, RULE);
 expect(await style(title.locator('.title-banner'), 'backgroundColor', '::before')).toBe(rgb('#c8102e'));
 const start = await show(page, HIGHLIGHT);
 expect(await style(start.locator(HIGHLIGHT), 'color')).toBe(rgb('#c8102e'));
 const slide = await show(page, STANDARD);
 expect(await style(slide.locator('.pub-slide-header'), 'color')).toBe(rgb('#245b78'));
 expect(await style(slide.locator('.pub-body a'), 'color')).toBe(rgb('#245b78'));
 await page.close();
});

test('Present with the bundled Theme', async () => {
 const page = await open('default');
 const slide = await show(page, STANDARD);
 const section = await slide.boundingBox();
 const title = await slide.locator('.pub-slide-title').boundingBox();
 expect(px(await style(slide.locator('.pub-body').first(), 'fontSize'))).toBeCloseTo(36, 1);
 expect((title.x - section.x) / (section.width / 1600)).toBeCloseTo(56, 0);
 expect(await style(slide.locator('.pub-slide-header'), 'color')).toBe(rgb('#1b5f7a'));
 expect(await style(slide.locator('.pub-body a'), 'color')).toBe(rgb('#1b5f7a'));
 const opening = await show(page, RULE);
 expect(await style(opening.locator('.title-banner'), 'backgroundColor', '::before')).toBe(rgb('#b5541c'));
 await page.close();
});

test('Fall back to the accent', async () => {
 const page = await open('own-base');
 const title = await show(page, RULE);
 expect(await style(title.locator('.title-banner'), 'backgroundColor', '::before')).toBe(rgb('#245b78'));
 const start = await show(page, HIGHLIGHT);
 expect(await style(start.locator(HIGHLIGHT), 'color')).toBe(rgb('#245b78'));
 await page.close();
});
