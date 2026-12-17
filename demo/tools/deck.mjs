// A generated Presentation, opened in Chromium the way a reader opens it. Used
// by the native check (content fitting of every Slide) and by the capture of
// Presentation screenshots.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from '@playwright/test';

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf',
};

/** The native size of a Presentation of Suite Default. */
export const NATIVE_SIZE = { width: 1280, height: 720 };

/**
 * Serves `directory` (the `presentation` folder of a build) on a local port,
 * opens its `index.html` and calls `use({page, base, problems})`. `problems`
 * collects page errors, console errors and failed requests of the page. `init`
 * is a script that runs in the page before any script of the Presentation.
 */
export async function withDeck(directory, use, { viewport = NATIVE_SIZE, colorScheme = 'light', init = null } = {}) {
  const root = path.resolve(directory);
  const missing = [];
  const server = createServer(async (request, response) => {
    try {
      const name = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname);
      const file = path.resolve(root, `.${name}`);
      if (file !== root && !file.startsWith(root + path.sep)) throw new Error('outside');
      const data = await readFile(file);
      response.writeHead(200, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
      response.end(data);
    } catch { missing.push(request.url); response.writeHead(404); response.end(); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ headless: true, executablePath: process.env.LECTURER_TEST_CHROMIUM || chromium.executablePath(), args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage({ viewport, colorScheme });
    if (init) await page.addInitScript(init);
    const problems = [];
    page.on('pageerror', error => problems.push(`page error: ${error.message}`));
    page.on('console', message => { if (message.type() === 'error') problems.push(`console error: ${message.text()}`); });
    await page.goto(`${base}/index.html`);
    await page.waitForFunction(() => window.LecturerDeck?.isReady());
    await page.evaluate(() => Promise.all([...document.images].map(image => image.decode().catch(() => {}))));
    for (const url of missing) problems.push(`not found: ${url}`);
    return await use({ page, base, problems, missing });
  } finally {
    await browser.close();
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
}

/**
 * Visits every Slide of the open deck in order and returns one record per Slide:
 * `{index, title, chapter, scale, expanded}`. `scale` is the content scale that
 * slide content fitting applied (1 for a Slide at full size). `each(record)`
 * runs while the Slide is shown, for example to take a screenshot.
 */
export async function visitSlides(page, each = async () => {}) {
  const count = await page.evaluate(() => window.LecturerDeck.getSlides().length);
  const records = [];
  for (let index = 0; index < count; index += 1) {
    const record = await page.evaluate(async index => {
      const frame = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      window.LecturerDeck.slide(index);
      await frame();
      const slide = window.LecturerDeck.getCurrentSlide();
      await Promise.all([...slide.querySelectorAll('img')].map(image => image.decode().catch(() => {})));
      // The fit settles when two successive readings agree.
      const read = () => Number(slide.querySelector('.pub-content')?.style.getPropertyValue('--pub-content-scale') || 1);
      let scale = read();
      for (let attempt = 0; attempt < 40; attempt += 1) {
        await new Promise(resolve => setTimeout(resolve, 50));
        await frame();
        const next = read();
        if (next === scale && attempt >= 3) break;
        scale = next;
      }
      return {
        index, scale,
        title: slide.querySelector('.pub-slide-title')?.textContent.trim() ?? '',
        chapter: slide.querySelector('.pub-chapter-heading, .pub-chapter')?.textContent.trim() ?? '',
        sourceUuid: slide.dataset.pubSourceUuid ?? slide.dataset.sourceUuid ?? null,
        expanded: slide.classList.contains('pub-expand-height') || slide.dataset.pubExpandHeight === 'true',
        dataset: { ...slide.dataset }, classes: slide.className,
      };
    }, index);
    await each(record);
    records.push(record);
  }
  return records;
}
