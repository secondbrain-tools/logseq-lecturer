// Font families that a Template or Theme ships (change ship-fonts-with-themes):
// the Presentation side of the requirements "Use the font families that a
// Template or Theme ships" and "Offer Source Sans Pro and a heading font in
// Suite Default" of neutral-default-theme. Decks come from
// scripts/theme_fonts_fixture.py: the real catalog, composition resolver,
// materializer, font binding and PresentationRenderer over template-modules.
// The test machine may have Source Sans Pro installed, so the computed family
// alone proves nothing; the tests assert which font files the deck loaded.
import {test,expect,chromium} from '@playwright/test';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import {root} from '../runtime.mjs';
import {serveDirectory} from '../serve-directory.mjs';

const VARIANTS = ['default', 'campus', 'campus-glyph', 'headed', 'georgia'];
let browser, output;
const servers = {};

test.beforeAll(async ({}, info) => {
 test.setTimeout(180000);
 output = info.outputPath('decks');
 execFileSync(path.join(root, '.venv/bin/python'), ['-I', 'scripts/theme_fonts_fixture.py', output], {cwd: root});
 browser = await chromium.launch({executablePath: process.env.LECTURER_TEST_CHROMIUM || chromium.executablePath(), args: ['--no-sandbox']});
 for (const variant of VARIANTS) servers[variant] = await serveDirectory(path.join(output, variant));
});

test.afterAll(async () => {
 await browser?.close();
 for (const server of Object.values(servers)) await server.close();
});

/** Opens a deck on its standard Slide, waits for its fonts, and reports families and loaded font files. */
async function open(variant) {
 const page = await browser.newPage({viewport: {width: 1280, height: 720}});
 const errors = [];
 page.on('pageerror', error => errors.push(error.message));
 await page.goto(servers[variant].url + '/index.html', {waitUntil: 'networkidle'});
 await page.waitForFunction(() => window.LecturerDeck?.isReady());
 const result = await page.evaluate(async () => {
  const index = LecturerDeck.getSlides().findIndex(slide => slide.matches('.pub-slide-standard'));
  LecturerDeck.slide(index);
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  await document.fonts.ready;
  await new Promise(resolve => setTimeout(resolve, 300));
  await document.fonts.ready;
  const slide = document.querySelector('section.present');
  const family = element => getComputedStyle(element).fontFamily;
  return {
   paragraph: family(slide.querySelector('.pub-body')),
   bold: family(slide.querySelector('.pub-body strong')),
   title: family(slide.querySelector('.pub-slide-title')),
   loaded: performance.getEntriesByType('resource').map(entry => entry.name).filter(name => /\.(ttf|otf|woff2?|eot)(\?|#|$)/.test(name)),
  };
 });
 result.base = servers[variant].url + '/';
 result.files = result.loaded.map(url => url.startsWith(result.base) ? url.slice(result.base.length) : url);
 expect(errors).toEqual([]);
 await page.close();
 return result;
}

const first = family => family.split(',')[0].trim().replace(/^["']|["']$/g, '');

test("Use a Theme's family in the Presentation", async () => {
 const deck = await open('campus');
 expect(first(deck.paragraph)).toBe('Source Sans Pro');
 // Regular and bold text come from the Theme's own files.
 expect(deck.files).toContain('themes/campus/fonts/source-sans-pro-regular.ttf');
 expect(deck.files).toContain('themes/campus/fonts/source-sans-pro-semibold.ttf');
});

test('Present on a machine without the font', async () => {
 const deck = await open('campus');
 // Every font the deck loads is a file inside the deck's own folder.
 expect(deck.loaded.length).toBeGreaterThan(0);
 for (const url of deck.loaded) expect(url.startsWith(deck.base)).toBe(true);
});

test('Show a character that the family lacks', async () => {
 const plain = await open('campus');
 const glyph = await open('campus-glyph');
 expect(plain.files.some(file => /DejaVuSans\.ttf$/.test(file))).toBe(false);
 expect(glyph.files.some(file => /DejaVuSans\.ttf$/.test(file))).toBe(true);
 expect(first(glyph.paragraph)).toBe('Source Sans Pro');
});

test('Keep both defaults', async () => {
 const deck = await open('default');
 expect(first(deck.paragraph)).toBe('Source Sans Pro');
 expect(first(deck.title)).toBe('Source Sans Pro');
 expect(deck.files.some(file => /source-sans-pro-regular\./.test(file))).toBe(true);
});

test('Set a heading font for Slides', async () => {
 const deck = await open('headed');
 expect(first(deck.title)).toBe('Source Sans Pro');
 expect(first(deck.paragraph)).toBe('DejaVu Sans');
});

test('Name a heading font that is not shipped', async () => {
 const deck = await open('georgia');
 expect(deck.title).toBe(deck.paragraph);
 expect(deck.title).not.toContain('Georgia');
});
