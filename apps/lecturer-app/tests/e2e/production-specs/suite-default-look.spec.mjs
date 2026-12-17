// The Presentation look of Suite Default (change refresh-suite-default-slides).
// Each test names the requirement and scenario of neutral-default-theme that it
// checks. Decks come from scripts/suite_default_look_fixture.py: the real
// catalog, materializer and PresentationRenderer over template-modules.
import {test,expect,chromium} from '@playwright/test';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import {inflateSync} from 'node:zlib';
import {root} from '../runtime.mjs';
import {serveDirectory} from '../serve-directory.mjs';

let browser, output;
const servers = {};

test.beforeAll(async ({}, info) => {
 test.setTimeout(180000);
 output = info.outputPath('decks');
 execFileSync(path.join(root, '.venv/bin/python'), ['-I', 'scripts/suite_default_look_fixture.py', output], {cwd: root});
 browser = await chromium.launch({executablePath: process.env.LECTURER_TEST_CHROMIUM || chromium.executablePath(), args: ['--no-sandbox']});
 for (const variant of ['standard', 'profile', 'roadmap']) servers[variant] = await serveDirectory(path.join(output, variant));
});

test.afterAll(async () => {
 await browser?.close();
 for (const server of Object.values(servers)) await server.close();
});

async function open(variant, viewport = {width: 1280, height: 720}) {
 const page = await browser.newPage({viewport});
 const errors = [];
 page.on('pageerror', error => errors.push(error.message));
 await page.goto(servers[variant].url + '/index.html', {waitUntil: 'networkidle'});
 await page.waitForFunction(() => window.LecturerDeck?.isReady());
 page.errors = errors;
 return page;
}

/** Shows the Slide whose title (or generated contents heading) is `title`. */
async function show(page, title) {
 await page.evaluate(async title => {
  const slides = LecturerDeck.getSlides();
  const index = slides.findIndex(slide => slide.querySelector('.pub-slide-title, .pub-presentation-contents > h1')?.textContent.trim() === title);
  if (index < 0) throw new Error('No Slide ' + title);
  LecturerDeck.slide(index);
  const frame = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  await frame(); await new Promise(resolve => setTimeout(resolve, 250)); await frame();
 }, title);
 return page.locator('section.present');
}

/** The colour of the window's pixel at (x, y), read from a screenshot. */
async function paintedAt(page, x, y) {
 const png = await page.screenshot({clip: {x, y, width: 1, height: 1}, animations: 'disabled'});
 const chunks = [];
 for (let offset = 8; offset < png.length;) {
  const length = png.readUInt32BE(offset), type = png.toString('ascii', offset + 4, offset + 8);
  if (type === 'IDAT') chunks.push(png.subarray(offset + 8, offset + 8 + length));
  offset += 12 + length;
 }
 const [, r, g, b] = inflateSync(Buffer.concat(chunks)); // filter byte, then the first pixel
 return `rgb(${r}, ${g}, ${b})`;
}

const rgb = hex => `rgb(${[1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`;
const px = value => parseFloat(value);
const style = (locator, property) => locator.evaluate((element, property) => getComputedStyle(element)[property], property);

test.describe('Paint the presentation frame in the Slide\'s background', () => {
 test('Use a background that is not white', async () => {
  const page = await open('profile');
  await show(page, 'Authored spacing and radius');
  expect(await paintedAt(page, 4, 360)).toBe(rgb('#fdfcf9'));
  expect(await paintedAt(page, 640, 360)).toBe(rgb('#fdfcf9'));
  await page.close();
 });

 test('Show a Slide in a window of other proportions', async () => {
  const page = await open('profile', {width: 1024, height: 768});
  await show(page, 'Authored spacing and radius');
  expect(await paintedAt(page, 512, 4)).toBe(rgb('#fdfcf9'));
  expect(await paintedAt(page, 512, 764)).toBe(rgb('#fdfcf9'));
  await page.close();
 });

 test('Keep an authored Slide colour', async () => {
  const page = await open('standard');
  await show(page, 'Coloured');
  expect(await paintedAt(page, 640, 360)).toBe(rgb('#cfe6e1'));
  expect(await paintedAt(page, 4, 360)).toBe(rgb('#cfe6e1'));
  await page.close();
 });
});

test.describe('Scale the footer with the Slide', () => {
 const ratio = async viewport => {
  const page = await open('standard', viewport);
  const slide = await show(page, 'Plain text');
  const footer = await page.locator('[data-template-footer] .left').boundingBox();
  const title = await slide.locator('.pub-slide-title').boundingBox();
  await page.close();
  return footer.height / title.height;
 };

 test('Present in a small and a large window', async () => {
  const small = await ratio({width: 1280, height: 720});
  const large = await ratio({width: 1920, height: 1080});
  expect(Math.abs(small - large) / large).toBeLessThan(0.03);
 });

 test('Align the footer with the content', async () => {
  const page = await open('standard');
  const slide = await show(page, 'Plain text');
  const date = await page.locator('[data-template-footer] .left').boundingBox();
  const number = await page.locator('[data-template-footer] .right').boundingBox();
  const title = await slide.locator('.pub-slide-title').boundingBox();
  const content = await slide.locator('.pub-content').boundingBox();
  expect(Math.abs(date.x - title.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(number.x + number.width - (content.x + content.width))).toBeLessThanOrEqual(1);
  await page.close();
 });

 test('Keep the footer hidden where it was hidden', async () => {
  const page = await open('standard');
  for (const title of ['Logseq Lecturer tour', 'Bare', 'Without footer']) {
   await show(page, title);
   await expect(page.locator('[data-template-footer]')).toBeHidden();
   await expect(page.locator('[data-template-footer] .right')).toBeHidden();
  }
  await page.close();
 });
});

test.describe('Space the content of a Slide relative to its text size', () => {
 test('Lay out two Cards without any spacing setting', async () => {
  const page = await open('standard');
  const slide = await show(page, 'One outline, two outputs');
  const values = await slide.evaluate(section => {
   const scale = LecturerDeck.getScale();
   const [left, right] = [...section.querySelectorAll('.pub-view-card')];
   return {
    text: parseFloat(getComputedStyle(section).fontSize),
    gap: (right.getBoundingClientRect().left - left.getBoundingClientRect().right) / scale,
    padding: parseFloat(getComputedStyle(left).paddingTop),
   };
  });
  expect(values.gap).toBeGreaterThanOrEqual(values.text / 2);
  expect(values.padding).toBeGreaterThanOrEqual(values.text / 2);
  await page.close();
 });

 test('Reduce the text of one Card', async () => {
  const page = await open('standard');
  const slide = await show(page, 'One outline, two outputs');
  const cards = slide.locator('.pub-view-card');
  const normal = px(await style(cards.nth(0), 'paddingTop')), scaled = px(await style(cards.nth(1), 'paddingTop'));
  expect(scaled / normal).toBeCloseTo(0.8, 2);
  await page.close();
 });

 test('Keep an authored spacing', async () => {
  const page = await open('profile');
  const slide = await show(page, 'Authored spacing and radius');
  const gap = await slide.evaluate(section => {
   const [left, right] = [...section.querySelectorAll('.pub-content > .pub-children > .pub-cell')];
   return (right.getBoundingClientRect().left - left.getBoundingClientRect().right) / LecturerDeck.getScale();
  });
  expect(gap).toBeCloseTo(8 * 96 / 72, 0);
  await page.close();
 });
});

test.describe('Show a clear order of text sizes on a standard Slide', () => {
 test('Read a Slide title as written', async () => {
  const page = await open('standard');
  const slide = await show(page, 'Plain text');
  const title = slide.locator('.pub-slide-title');
  expect(await title.evaluate(element => element.innerText)).toBe('Plain text');
  const body = slide.locator('.pub-body', {hasText: 'A paragraph of body text'}).first();
  expect(px(await style(title, 'fontSize'))).toBeGreaterThanOrEqual(1.5 * px(await style(body, 'fontSize')));
  await page.close();
 });

 test('Read a figure caption', async () => {
  const page = await open('standard');
  const slide = await show(page, 'Plain text');
  const caption = px(await style(slide.locator('figcaption').first(), 'fontSize'));
  const body = px(await style(slide.locator('.pub-body', {hasText: 'A paragraph of body text'}).first(), 'fontSize'));
  expect(caption).toBeLessThan(body);
  await page.close();
 });

 test('Tell a Card\'s title from its content', async () => {
  const page = await open('standard');
  let slide = await show(page, 'One outline, two outputs');
  const card = slide.locator('.pub-view-card').first();
  const title = Number(await style(card.locator(':scope > .pub-body'), 'fontWeight'));
  const child = Number(await style(card.locator(':scope > .pub-children .pub-body').first(), 'fontWeight'));
  expect(title).toBeGreaterThan(child);
  slide = await show(page, 'Plain text');
  const leaf = Number(await style(slide.locator('.pub-view-card > .pub-body', {hasText: 'First, this block fades in.'}), 'fontWeight'));
  const body = Number(await style(slide.locator('.pub-body', {hasText: 'A paragraph of body text'}).first(), 'fontWeight'));
  expect(leaf).toBe(body);
  await page.close();
 });
});

test.describe('Draw semantic surfaces and tone labels consistently', () => {
 const icon = label => label.evaluate(element => {
  const glyph = element.querySelector('[aria-hidden="true"]');
  const s = getComputedStyle(glyph);
  return {mask: s.maskImage || s.webkitMaskImage, fill: s.backgroundColor, colour: getComputedStyle(element).color,
          hidden: glyph.getAttribute('aria-hidden'), name: element.getAttribute('aria-label')};
 });

 test('Tell Warning from Danger', async () => {
  const page = await open('standard');
  const slide = await show(page, 'Tones');
  const warning = await icon(slide.locator('.pub-tone-warning .pub-status'));
  const danger = await icon(slide.locator('.pub-tone-danger .pub-status'));
  expect(warning.mask).toMatch(/url\(/);
  expect(danger.mask).toMatch(/url\(/);
  expect(warning.mask).not.toBe(danger.mask);
  expect(warning.fill).toBe(warning.colour);
  expect(danger.fill).toBe(danger.colour);
  expect(warning.fill).not.toBe(danger.fill);
  expect([warning.name, danger.name, warning.hidden]).toEqual(['Warning', 'Danger', 'true']);
  const masks = [];
  for (const tone of ['info', 'success', 'warning', 'danger', 'important'])
   masks.push((await icon(slide.locator(`.pub-tone-${tone} .pub-status`))).mask);
  expect(new Set(masks).size).toBe(5);
  await page.close();
 });

 test('Ask a question without a generated heading', async () => {
  const page = await open('standard');
  const slide = await show(page, 'Discussion');
  const card = slide.locator('.pub-tone-question');
  await expect(card.getByRole('img',{name:'Question'})).toHaveCount(1);
  await expect(card.locator('.pub-tone-name')).toBeHidden();
  const marker = await card.locator('.pub-status').boundingBox();
  const line = await card.locator('.pub-body').boundingBox();
  expect(marker.x + marker.width).toBeLessThan(line.x);
  expect(Math.abs(marker.y + marker.height/2 - line.y - line.height/2)).toBeLessThan(line.height/4);
  expect((await icon(card.locator('.pub-status'))).mask).toMatch(/url\(/);
  await page.close();
 });

 test('Nest a Callout in a Card', async () => {
  const page = await open('standard');
  const slide = await show(page, 'Nested');
  const outer = px(await style(slide.locator('.pub-view-card').first(), 'borderTopLeftRadius'));
  const inner = px(await style(slide.locator('.pub-view-callout').first(), 'borderTopLeftRadius'));
  expect(outer).toBeGreaterThan(0);
  expect(inner).toBeCloseTo(outer, 1);
  await page.close();
 });

 test('Set square corners', async () => {
  const page = await open('profile');
  const slide = await show(page, 'Authored spacing and radius');
  expect(px(await style(slide.locator('.pub-view-card').first(), 'borderTopLeftRadius'))).toBe(0);
  expect(px(await style(slide.locator('.pub-view-callout').first(), 'borderTopLeftRadius'))).toBe(0);
  await page.close();
 });
});

test.describe('Open a Chapter with its title as the headline', () => {
 test('Open the second of twelve Chapters with a roadmap', async () => {
  const page = await open('standard');
  const following = px(await style((await show(page, 'Tones')).locator('.pub-slide-title'), 'fontSize'));
  const slide = await show(page, 'Set up');
  const heading = slide.locator('.pub-presentation-contents > h1');
  expect(await heading.evaluate(element => element.innerText)).toBe('Set up');
  expect(px(await style(heading, 'fontSize'))).toBeGreaterThan(following);
  const entries = slide.locator('.pub-toc-list li');
  const current = slide.locator('.pub-toc-list li', {has: page.locator('a[aria-current="location"]')});
  const other = entries.filter({hasNot: page.locator('a[aria-current="location"]')});
  const accent = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--pub-accent').trim());
  const currentLink = current.locator('a');
  expect(await style(currentLink, 'color')).toBe(rgb(accent));
  expect(Number(await style(currentLink, 'fontWeight'))).toBeGreaterThan(Number(await style(other.first().locator('a'), 'fontWeight')));
  const muted = await style(page.locator('[data-template-footer]'), 'color');
  for (const link of await other.locator('a').all()) expect(await style(link, 'color')).toBe(muted);
  const body = px(await style(page.locator('section.present'), 'fontSize'));
  expect(px(await style(entries.first(), 'fontSize'))).toBeLessThan(body);
  await page.close();
 });

 test('Open a Chapter with both lists', async () => {
  const page = await open('standard');
  const slide = await show(page, 'Author in Logseq');
  const heading = slide.locator('.pub-presentation-contents > h1');
  const largest = await slide.evaluate(section => {
   const heading = section.querySelector('.pub-presentation-contents > h1');
   const size = parseFloat(getComputedStyle(heading).fontSize);
   return [...section.querySelectorAll('h2, li, a')].every(element => parseFloat(getComputedStyle(element).fontSize) < size);
  });
  expect(largest).toBe(true);
  await expect(slide.getByRole('navigation', {name: 'Presentation roadmap'}).locator('a')).toHaveCount(3);
  await expect(slide.getByRole('navigation', {name: 'Chapter contents'}).locator('a')).toHaveCount(2);
  const box = await heading.boundingBox();
  for (const list of await slide.locator('.pub-toc-list').all()) {
   const other = await list.boundingBox();
   const apart = other.x >= box.x + box.width || other.x + other.width <= box.x || other.y >= box.y + box.height || other.y + other.height <= box.y;
   expect(apart).toBe(true);
  }
  await page.close();
 });

 test('Keep the title of a long roadmap visible', async () => {
  const page = await open('roadmap');
  const slide = await show(page, 'Chapter number 15');
  const heading = await slide.locator('.pub-presentation-contents > h1').boundingBox();
  const section = await slide.boundingBox();
  expect(heading.y).toBeGreaterThanOrEqual(section.y);
  expect(heading.y + heading.height).toBeLessThanOrEqual(section.y + section.height);
  await expect(slide.getByRole('navigation', {name: 'Presentation roadmap'}).locator('a')).toHaveCount(30);
  const last = slide.getByRole('navigation', {name: 'Presentation roadmap'}).locator('a').last();
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport();
  await page.close();
 });
});

test.describe('Order the texts of a Title Slide by importance', () => {
 const order = async (page, title) => {
  const slide = await show(page, title);
  const size = selector => style(slide.locator(selector), 'fontSize').then(px);
  return {
   slide,
   text: await slide.locator('.pub-slide-title').evaluate(element => element.innerText),
   subtitle: await slide.locator('.pub-meta-subtitle').evaluate(element => element.innerText),
   sizes: [await size('.pub-slide-title'), await size('.pub-meta-subtitle'), await size('.pub-meta-date'), await size('.pub-meta-author')],
   weight: Number(await style(slide.locator('.pub-meta-subtitle'), 'fontWeight')),
  };
 };
 const contrast = (a, b) => {
  const luminance = colour => {
   const [r, g, b] = colour.match(/[\d.]+/g).slice(0, 3).map(Number).map(v => v / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
   return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
 };

 for (const [scenario, title] of [['Read a Banner Title Slide', 'Logseq Lecturer tour'], ['Read a Plain Title Slide', 'Thank you']]) {
  test(scenario, async () => {
   const page = await open('standard');
   const result = await order(page, title);
   expect(result.text).toBe(title);
   expect(result.subtitle).toBe('From a Logseq outline to slides and a handout');
   const [titleSize, subtitleSize, dateSize, authorSize] = result.sizes;
   expect(titleSize).toBeGreaterThan(subtitleSize);
   expect(subtitleSize).toBeGreaterThan(dateSize);
   expect(subtitleSize).toBeGreaterThan(authorSize);
   expect(result.weight).toBe(400);
   if (title === 'Logseq Lecturer tour') {
    const banner = await style(result.slide.locator('.title-banner'), 'backgroundColor');
    for (const selector of ['.pub-slide-title', '.pub-meta-subtitle', '.pub-meta-date', '.pub-meta-author'])
     expect(contrast(await style(result.slide.locator(selector), 'color'), banner)).toBeGreaterThanOrEqual(4.5);
   }
   await page.close();
  });
 }
});

// add-date-format-setting: Suite Default shows the date text that Publishing gives it, in its default numeric form.
test('Show the date in numeric form on the Title Slide and in the footer', async () => {
 const page = await open('standard');
 const dates = await page.evaluate(() => [...document.querySelectorAll('.pub-meta-date, [data-template-footer] .left')].map(element => element.textContent.trim()));
 expect(dates.length).toBeGreaterThanOrEqual(2);
 expect(new Set(dates)).toEqual(new Set(['12.12.2026']));
 await page.close();
});

test('The fixture decks have no page errors', async () => {
 for (const variant of ['standard', 'profile', 'roadmap']) {
  const page = await open(variant);
  expect(page.errors).toEqual([]);
  await page.close();
 }
});
