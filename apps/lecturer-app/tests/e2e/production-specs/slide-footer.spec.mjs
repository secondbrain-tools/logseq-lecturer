// The footer texts of a Slide in Suite Default (change fill-slide-footer-from-publication).
// Each test names the requirement and scenario of neutral-default-theme that it
// checks. Decks come from scripts/slide_footer_fixture.py: the real catalog,
// materializer and PresentationRenderer over template-modules.
import {test,expect,chromium} from '@playwright/test';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import {root} from '../runtime.mjs';
import {serveDirectory} from '../serve-directory.mjs';

const VARIANTS = ['counted', 'signals', 'chapter', 'long', 'none', 'sequence', 'app-footer'];
let browser, output;
const servers = {};

test.beforeAll(async ({}, info) => {
 test.setTimeout(180000);
 output = info.outputPath('decks');
 execFileSync(path.join(root, '.venv/bin/python'), ['-I', 'scripts/slide_footer_fixture.py', output], {cwd: root});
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

/** Shows the Slide at a zero-based position of the running deck. */
async function showAt(page, index) {
 await page.evaluate(async index => {
  LecturerDeck.slide(index);
  const frame = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  await frame(); await new Promise(resolve => setTimeout(resolve, 150)); await frame();
 }, index);
}

const footerTexts = page => page.evaluate(() => Object.fromEntries(['left', 'center', 'right'].map(side =>
 [side, document.querySelector(`[data-template-footer] .${side}`)?.textContent ?? null])));

/** The box of the text itself, not of its column. */
const textBox = (page, side) => page.evaluate(side => {
 const element = document.querySelector(`[data-template-footer] .${side}`);
 const range = document.createRange(); range.selectNodeContents(element);
 const {x, y, width, height} = range.getBoundingClientRect();
 return {x, y, width, height};
}, side);

test.describe('Fill the footer of a Slide from the Publication', () => {
 test('Count the Slides as the running deck does', async () => {
  // Title Slides, generated chapter-start Slides and Slides hidden from the Presentation.
  const page = await open('counted');
  const result = await page.evaluate(() => LecturerDeck.getSlides().map((slide, index, all) => ({
   expected: `${index + 1} / ${all.length}`, rendered: slide.dataset.footerRight ?? null,
   generated: slide.classList.contains('pub-generated-slide')})));
  expect(result.some(slide => slide.generated)).toBe(true);
  expect(result.map(slide => slide.rendered)).toEqual(result.map(slide => slide.expected));
  expect(page.errors).toEqual([]);
  await page.close();
 });
});

test.describe('Count every step of a sequence', () => {
 const steps = page => page.evaluate(() => LecturerDeck.getSlides().map((slide, index, all) => ({
  expected: `${index + 1} / ${all.length}`, rendered: slide.dataset.footerRight ?? null,
  shown: slide.querySelector('.pub-footer-right')?.textContent ?? null, left: slide.dataset.footerLeft ?? null})));

 test('In a Template with one footer for the deck', async () => {
  const page = await open('sequence');
  const result = await steps(page);
  // Eight authored Slides; the sequences add 2, 1 + 2, and 1 + 2 further steps.
  expect(result.length).toBe(16);
  expect(result.map(slide => slide.rendered)).toEqual(result.map(slide => slide.expected));
  expect(new Set(result.map(slide => slide.left))).toEqual(new Set(['14.12.2026']));
  for (const index of [1, 2, 3, 4, 7, 15]) {
   await showAt(page, index);
   expect(await footerTexts(page)).toMatchObject({right: `${index + 1} / 16`});
  }
  expect(page.errors).toEqual([]);
  await page.close();
 });

 test('In the footer of the Lecturer app', async () => {
  const page = await open('app-footer');
  const result = await steps(page);
  expect(result.length).toBe(16);
  expect(result.map(slide => slide.shown)).toEqual(result.map(slide => slide.expected));
  expect(page.errors).toEqual([]);
  await page.close();
 });
});

test.describe('Show three footer texts in Suite Default', () => {
 test('Open an unchanged Publication', async () => {
  const page = await open('signals');
  expect(await page.evaluate(() => LecturerDeck.getSlides().length)).toBe(24);
  await showAt(page, 2);
  expect(await footerTexts(page)).toEqual({left: '14.12.2026', center: 'Signals and Systems', right: '3 / 24'});
  expect(await page.locator('[data-template-footer]').isVisible()).toBe(true);
  await page.close();
 });

 test('Move to the next Chapter', async () => {
  const page = await open('chapter');
  await showAt(page, 2);
  expect(await footerTexts(page)).toMatchObject({center: '1 Signals', right: '3 / 24'});
  await showAt(page, 3);
  expect(await footerTexts(page)).toMatchObject({center: '2 Fourier series', right: '4 / 24'});
  await page.close();
 });

 test('Shorten a long center text', async () => {
  const page = await open('long');
  await showAt(page, 2);
  const center = page.locator('[data-template-footer] .center');
  expect((await center.textContent()).length).toBe(200);
  const style = await center.evaluate(element => {
   const s = getComputedStyle(element);
   return {overflow: s.overflow, ellipsis: s.textOverflow, wrap: s.whiteSpace, clipped: element.scrollWidth > element.clientWidth,
    lines: Math.round(element.getBoundingClientRect().height / parseFloat(s.lineHeight))};
  });
  expect(style).toEqual({overflow: 'hidden', ellipsis: 'ellipsis', wrap: 'nowrap', clipped: true, lines: 1});
  const [left, middle, right] = [await textBox(page, 'left'), await center.boundingBox(), await textBox(page, 'right')];
  expect(await footerTexts(page)).toMatchObject({left: '14.12.2026', right: '3 / 24'});
  expect(left.x + left.width).toBeLessThanOrEqual(middle.x);
  expect(middle.x + middle.width).toBeLessThanOrEqual(right.x);
  await page.close();
 });

 test('Leave out the left and center texts', async () => {
  const page = await open('none');
  await showAt(page, 2);
  expect(await footerTexts(page)).toEqual({left: '', center: '', right: '3 / 24'});
  const number = await textBox(page, 'right');
  const content = await page.locator('section.present .pub-content').boundingBox();
  expect(Math.abs(number.x + number.width - (content.x + content.width))).toBeLessThanOrEqual(1);
  await page.close();
 });

 test('Center the center text in the content area', async () => {
  const page = await open('signals');
  await showAt(page, 2);
  const center = await textBox(page, 'center');
  const content = await page.locator('section.present .pub-content').boundingBox();
  expect(Math.abs(center.x + center.width / 2 - (content.x + content.width / 2))).toBeLessThanOrEqual(1);
  await page.close();
 });
});
