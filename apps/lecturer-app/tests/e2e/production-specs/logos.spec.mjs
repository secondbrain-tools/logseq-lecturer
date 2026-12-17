// The logo slots of Suite Default (change place-logos-in-template-slots): requirements
// "Show a title logo and a corner logo in Suite Default" and "Take a logo from the Design
// profile" of neutral-default-theme. Decks come from scripts/logos_fixture.py.
import {test,expect,chromium} from '@playwright/test';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import {root} from '../runtime.mjs';
import {serveDirectory} from '../serve-directory.mjs';

const LONG = 'Why a signal that is sampled below twice its highest frequency cannot be told apart from another signal of lower frequency';
let browser, output;
const servers = {}, pages = {};

test.beforeAll(async ({}, info) => {
 test.setTimeout(240000);
 output = info.outputPath('decks');
 execFileSync(path.join(root, '.venv/bin/python'), ['-I', 'scripts/logos_fixture.py', output], {cwd: root});
 browser = await chromium.launch({executablePath: process.env.LECTURER_TEST_CHROMIUM || chromium.executablePath(), args: ['--no-sandbox']});
});

test.afterAll(async () => {
 await browser?.close();
 for (const server of Object.values(servers)) await server.close();
});

/** Measures one Slide of a deck on its canvas of 1600 x 900. */
async function measure(deck, id, width = 1600) {
 const key = deck + width;
 if (!pages[key]) {
  servers[deck] ??= await serveDirectory(path.join(output, deck));
  const page = pages[key] = await browser.newPage({viewport: {width, height: Math.round(width * 9 / 16)}});
  await page.goto(servers[deck].url + '/index.html', {waitUntil: 'networkidle'});
  await page.waitForFunction(() => window.LecturerDeck?.isReady());
 }
 return pages[key].evaluate(async id => {
  const slides = LecturerDeck.getSlides();
  const index = id === 'chapter' ? slides.findIndex(s => s.classList.contains('pub-generated-slide'))
   : slides.findIndex(s => s.querySelector('h1')?.textContent.trim() === id.title && (s.dataset.hideChrome === 'true') === Boolean(id.hidden)
    || id.untitled && !s.querySelector('h1') && !s.classList.contains('pub-generated-slide'));
  if (index < 0) throw new Error('No Slide ' + JSON.stringify(id));
  LecturerDeck.slide(index);
  await new Promise(resolve => setTimeout(resolve, 300));
  const slide = LecturerDeck.getCurrentSlide(), origin = slide.getBoundingClientRect(), scale = origin.width / 1600;
  const box = rect => ({left: (rect.left - origin.left) / scale, right: (rect.right - origin.left) / scale,
   top: (rect.top - origin.top) / scale, bottom: (rect.bottom - origin.top) / scale, width: rect.width / scale, height: rect.height / scale});
  const text = slide.querySelector('h1'), range = document.createRange();
  if (text) range.selectNodeContents(text);
  const image = slide.querySelector('.suite-logo'), title = slide.querySelector('.pub-theme-logo');
  if (image) await image.decode();
  return {logo: image && {...box(image.getBoundingClientRect()), source: image.getAttribute('src'), alt: image.getAttribute('alt')},
   titleLogo: title && {...box(title.getBoundingClientRect()), source: title.getAttribute('src'), before: Boolean(title.compareDocumentPosition(text) & 4)},
   lines: text ? [...range.getClientRects()].filter(r => r.width).map(box) : [],
   content: box(slide.querySelector('.pub-content').getBoundingClientRect()), logos: slide.querySelectorAll('img').length};
 }, id);
}

const short = {title: 'Sampling theorem'}, title = {title: 'Signals and Systems'}, inverse = {title: 'Aliasing'};
const near = (value, expected, tolerance = 1) => expect(Math.abs(value - expected), `${value} is not ${expected}`).toBeLessThanOrEqual(tolerance);

test('A Presentation without a logo shows none', async () => {
 for (const id of [title, short, inverse, 'chapter']) expect((await measure('plain', id)).logos).toBe(0);
});

test('A Theme that ships a logo today shows it on the Title Slide only', async () => {
 const slide = await measure('existing', title);
 expect(slide.titleLogo).toMatchObject({source: 'themes/existing/logos/mark.svg', before: true});
 for (const id of [short, inverse, 'chapter']) expect((await measure('existing', id)).logos).toBe(0);
});

test('The corner logo is 40 px high at the right edge of the content area, level with the title', async () => {
 for (const width of [1600, 1100]) {
  const {logo, lines} = await measure('campus', short, width);
  expect(logo).toMatchObject({source: 'themes/campus/logos/mark.svg', alt: ''});
  near(logo.height, 40); near(logo.width, 80); near(logo.right, 1600 - 56);
  near((logo.top + logo.bottom) / 2, (lines[0].top + lines[0].bottom) / 2, 6);
 }
 expect((await measure('campus', title)).logos).toBe(0);
 near((await measure('campus', 'chapter')).logo.right, 1600 - 56);
});

test('A long title wraps before the logo', async () => {
 for (const deck of ['campus', 'wide', 'large']) {
  const {logo, lines} = await measure(deck, {title: LONG});
  expect(LONG.length).toBeGreaterThanOrEqual(120);
  expect(lines.length).toBeGreaterThan(1);
  for (const line of lines) expect(line.right).toBeLessThan(logo.left - 10);
 }
});

test('A logo takes no height from the content', async () => {
 for (const deck of ['campus', 'wide', 'large']) {
  const [without, with_] = [await measure('plain', short), await measure(deck, short)];
  near(with_.content.top, without.content.top); near(with_.content.height, without.content.height);
 }
 const [without, with_] = [await measure('plain', {untitled: true}), await measure('campus', {untitled: true})];
 expect(with_.logo).not.toBeNull(); near(with_.content.height, without.content.height);
});

test('A dark Slide shows the light logo', async () => {
 expect((await measure('campus', short)).logo.source).toBe('themes/campus/logos/mark.svg');
 expect((await measure('campus', inverse)).logo.source).toBe('themes/campus/logos/mark-white.svg');
 expect((await measure('wide', inverse)).logo.source).toBe('themes/wide/logos/wide.svg');
});

test('Hidden decoration hides the logo, and the title uses the full width', async () => {
 const hidden = await measure('campus', {title: LONG, hidden: true}), shown = await measure('campus', {title: LONG});
 expect(hidden.logos).toBe(0);
 expect(Math.max(...hidden.lines.map(l => l.right))).toBeGreaterThan(shown.logo.left);
});

test('A Theme can enlarge the corner logo', async () => {
 const {logo} = await measure('large', short);
 near(logo.height, 56); near(logo.width, 112); near(logo.right, 1600 - 56);
});

test('The logos of the Design profile replace those of the Theme', async () => {
 expect((await measure('profile', title)).titleLogo).toMatchObject({source: 'assets/department.svg', before: true});
 expect((await measure('profile', short)).logo.source).toBe('assets/department.svg');
 expect((await measure('profile', inverse)).logo.source).toBe('assets/department-white.svg');
 expect((await measure('profile', 'chapter')).logo.source).toBe('assets/department.svg');
});

test('A logo for the Title Slide appears on no other Slide', async () => {
 expect((await measure('profile-title', title)).titleLogo.source).toBe('assets/department.svg');
 for (const id of [short, inverse, 'chapter']) expect((await measure('profile-title', id)).logos).toBe(0);
});
