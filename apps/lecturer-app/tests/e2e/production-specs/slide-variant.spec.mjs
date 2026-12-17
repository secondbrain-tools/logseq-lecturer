// The inverse Slide variant of Suite Default (change add-inverse-slide-variant):
// requirement "Offer an inverse Slide variant in Suite Default" of
// neutral-default-theme. Decks come from scripts/slide_variant_fixture.py.
import {test,expect,chromium} from '@playwright/test';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import {root} from '../runtime.mjs';
import {serveDirectory} from '../serve-directory.mjs';

let browser, output;
const servers = {};

test.beforeAll(async ({}, info) => {
 test.setTimeout(240000);
 output = info.outputPath('decks');
 execFileSync(path.join(root, '.venv/bin/python'), ['-I', 'scripts/slide_variant_fixture.py', output], {cwd: root});
 browser = await chromium.launch({executablePath: process.env.LECTURER_TEST_CHROMIUM || chromium.executablePath(), args: ['--no-sandbox']});
 for (const deck of ['default', 'campus', 'plain-colours', 'dark']) servers[deck] = await serveDirectory(path.join(output, deck));
});

test.afterAll(async () => {
 await browser?.close();
 for (const server of Object.values(servers)) await server.close();
});

async function open(deck) {
 // Wider than 16:9, so that the area beside the Slide is visible.
 const page = await browser.newPage({viewport: {width: 1500, height: 720}});
 const errors = [];
 page.on('pageerror', error => errors.push(error.message));
 await page.goto(servers[deck].url + '/index.html', {waitUntil: 'networkidle'});
 await page.waitForFunction(() => window.LecturerDeck?.isReady());
 await page.evaluate(() => {
  const context = Object.assign(document.createElement('canvas'), {width: 1, height: 1}).getContext('2d', {willReadFrequently: true});
  const rgba = css => { context.clearRect(0, 0, 1, 1); context.fillStyle = css; context.fillRect(0, 0, 1, 1); return [...context.getImageData(0, 0, 1, 1).data]; };
  const hex = values => '#' + values.slice(0, 3).map(v => v.toString(16).padStart(2, '0')).join('');
  const luminance = values => values.slice(0, 3).map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)
   .reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0);
  const colour = (element, property = 'color', pseudo = null) => rgba(getComputedStyle(element, pseudo)[property]);
  // The nearest opaque background behind an element's text.
  const behind = element => { for (let e = element; e; e = e.parentElement) { const c = colour(e, 'backgroundColor'); if (c[3] > 250) return c; } return [255, 255, 255, 255]; };
  const ratio = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
  window.look = {
   colour: (element, property, pseudo) => hex(colour(element, property, pseudo)),
   contrast: (element, pseudo) => ratio(colour(element, 'color', pseudo), behind(element)),
   // Mean colour of the opaque pixels of an image as it is displayed.
   glyphs: image => {
    const canvas = Object.assign(document.createElement('canvas'), {width: 400, height: 120}), c = canvas.getContext('2d');
    c.filter = getComputedStyle(image).filter; c.drawImage(image, 0, 0, 400, 120);
    const data = c.getImageData(0, 0, 400, 120).data, sum = [0, 0, 0]; let count = 0;
    for (let i = 0; i < data.length; i += 4) if (data[i + 3] > 250) { count++; for (let k = 0; k < 3; k++) sum[k] += data[i + k]; }
    return {count, mean: sum.map(v => v / count), contrast: ratio(sum.map(v => v / count), behind(image))};
   },
  };
 });
 page.errors = errors;
 return page;
}

/** Shows the Slide with this title and variant and returns it. */
async function show(page, title, variant = 'inverse', selector = '*') {
 await page.evaluate(async ([title, variant, selector]) => {
  const index = LecturerDeck.getSlides().findIndex(slide => slide.dataset.slideVariant === variant
   && slide.querySelector('h1')?.textContent.trim() === title && slide.querySelector(selector));
  if (index < 0) throw new Error('No Slide ' + title + ' / ' + variant);
  LecturerDeck.slide(index);
  const frame = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  await frame(); await new Promise(resolve => setTimeout(resolve, 250)); await frame();
 }, [title, variant, selector]);
 return page.locator('section.present');
}

const colour = (locator, property = 'color', pseudo = null) => locator.evaluate((e, [p, s]) => look.colour(e, p, s), [property, pseudo]);
const contrast = (locator, pseudo = null) => locator.evaluate((e, s) => look.contrast(e, s), pseudo);
const frame = page => page.evaluate(() => ({
 area: look.colour(document.body, 'backgroundColor'), footer: look.colour(document.querySelector('[data-template-footer]'))}));

test('Make one Slide stand out', async () => {
 const page = await open('default');
 const slide = await show(page, 'Why sampling matters');
 expect(await colour(slide, 'backgroundColor')).toBe('#20252b');
 for (const part of ['.pub-slide-title', '.pub-body p', '.pub-body li']) expect(await colour(slide.locator(part).first()), part).toBe('#ffffff');
 expect(await contrast(slide.locator('.pub-body li').first(), '::marker')).toBeGreaterThanOrEqual(3);
 expect(await contrast(slide.locator('.pub-body a'))).toBeGreaterThanOrEqual(4.5);
 const standard = await show(page, 'Why sampling matters', 'standard');
 expect(await colour(standard, 'backgroundColor')).toBe('#ffffff');
 expect(await colour(standard.locator('.pub-body p').first())).toBe('#20252b');
 expect(await colour(standard.locator('.pub-body a'))).toBe('#1b5f7a');
 expect(page.errors).toEqual([]);
 await page.close();
});

test('Present the inverse Slide', async () => {
 const page = await open('default');
 await show(page, 'Why sampling matters', 'standard');
 const before = await frame(page);
 expect(before.area).toBe('#ffffff');
 await show(page, 'Why sampling matters');
 expect((await frame(page)).area).toBe('#20252b');
 expect(await page.locator('[data-template-footer]').evaluate(e => {
  const [r, g, b] = getComputedStyle(e).color.match(/[\d.]+/g).map(Number); return r + g + b > (r > 1 ? 450 : 1.8); })).toBe(true);
 await show(page, 'A callout and tables', 'standard');
 expect(await frame(page)).toEqual(before);
 await page.close();
});

test('Give a branded Theme its own inverse colours', async () => {
 const page = await open('campus');
 const slide = await show(page, 'Why sampling matters');
 expect(await colour(slide, 'backgroundColor')).toBe('#00305e');
 expect(await colour(slide.locator('.pub-body p').first())).toBe('#ffffff');
 expect(await colour(slide.locator('.pub-body a'))).toBe('#ffd200');
 expect((await frame(page)).area).toBe('#00305e');
 await page.close();
});

test('Use a Theme that sets nothing', async () => {
 const page = await open('plain-colours');
 const slide = await show(page, 'Why sampling matters');
 expect(await colour(slide, 'backgroundColor')).toBe('#002b36');
 expect(await colour(slide.locator('.pub-body p').first())).toBe('#fdf6e3');
 await page.close();
});

test('Put light text on a photo', async () => {
 const page = await open('default');
 const slide = await show(page, 'Field measurements');
 const photo = slide.locator('.pub-slide-background img');
 const [image, section] = [await photo.boundingBox(), await slide.boundingBox()];
 for (const [start, size] of [['x', 'width'], ['y', 'height']]) {
  expect(image[start]).toBeLessThanOrEqual(section[start] + 1);
  expect(image[start] + image[size]).toBeGreaterThanOrEqual(section[start] + section[size] - 1);
 }
 expect(await photo.evaluate(e => e.complete && e.naturalWidth > 0)).toBe(true);
 expect(await colour(slide.locator('.pub-slide-title'))).toBe('#ffffff');
 await page.close();
});

for (const deck of ['default', 'dark']) test(`Show a callout and a table (${deck})`, async () => {
 const page = await open(deck);
 const slide = await show(page, 'A callout and tables');
 const low = await slide.locator(':is(.pub-view-callout, table) :is(p, th, td, .pub-status, .pub-body)').evaluateAll(elements =>
  elements.filter(e => e.textContent.trim()).map(e => [e.tagName + ' ' + e.textContent.trim().slice(0, 30), look.contrast(e)]).filter(([, ratio]) => ratio < 4.5));
 expect(low).toEqual([]);
 await page.close();
});

test('Keep the titles and the Chapter-start Slide readable', async () => {
 const page = await open('default');
 for (const style of ['plain', 'banner']) {
  const slide = await show(page, 'Signals and Systems', 'inverse', style === 'banner' ? ':scope[data-title-style="banner"] .title-banner' : ':scope[data-title-style="plain"] .title-banner');
  for (const part of await slide.locator(':is(.pub-slide-title, .pub-meta-date, .pub-meta-author)').all()) expect(await contrast(part), style).toBeGreaterThanOrEqual(4.5);
 }
 const start = await show(page, 'Sampling', 'inverse', '.pub-toc-list');
 expect(await colour(start, 'backgroundColor')).toBe('#20252b');
 for (const part of await start.locator(':is(h1, .pub-toc-list a)').all()) expect(await contrast(part)).toBeGreaterThanOrEqual(4.5);
 await page.close();
});

const glyphs = (slide, name) => slide.locator(`img.pub-math[src="${name}.svg"]`).evaluate(e => look.glyphs(e));

test('Show a formula', async () => {
 const page = await open('default');
 const slide = await show(page, 'A formula');
 const black = await glyphs(slide, 'black'), red = await glyphs(slide, 'red');
 expect(black.count).toBeGreaterThan(50);
 expect(Math.min(...black.mean)).toBeGreaterThan(200);
 // A coloured formula keeps its hue and is readable.
 expect(red.contrast).toBeGreaterThanOrEqual(3);
 expect(red.mean[0]).toBeGreaterThan(red.mean[1] + 40);
 expect(red.mean[0]).toBeGreaterThan(red.mean[2] + 40);
 const standard = await glyphs(await show(page, 'A formula', 'standard'), 'black');
 expect(Math.max(...standard.mean)).toBeLessThan(60);
 await page.close();
});

test('Show a formula in a dark deck', async () => {
 const page = await open('dark');
 const standard = await glyphs(await show(page, 'A formula', 'standard'), 'black');
 expect(Math.min(...standard.mean)).toBeGreaterThan(200);
 const inverse = await glyphs(await show(page, 'A formula'), 'black');
 expect(Math.max(...inverse.mean)).toBeLessThan(60);
 await page.close();
});

test('Show code', async () => {
 const page = await open('default');
 const look = async variant => {
  const code = (await show(page, 'Code', variant)).locator('pre.pub-code');
  return {background: await colour(code, 'backgroundColor'), border: await colour(code, 'borderTopColor'), text: await colour(code),
   parts: await code.locator('code, code span').evaluateAll(list => list.map(e => getComputedStyle(e).color))};
 };
 expect(await look('inverse')).toEqual(await look('standard'));
 await page.close();
});
