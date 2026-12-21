/** V5 browser timing harness: drives the benchmark driver's preview through Playwright.

Usage:
  node scripts/benchmark_preview.mjs --variant small|heavy|combined \
      [--mode direct|history] [--warm 20] [--cold 5] [--edits 5]
      [--compare-reloads] alternates persistent edits with forced navigation on the small fixture
      [--driver <python>] [--chromium <executable>] [--workdir <directory>]

Measures separately:
  - cold open (fresh browser context) and warm reopen (shared browser cache)
  - browser navigation commit, iframe response, Reveal ready and paint
  - text edit follow: commit-to-updated-deck (reload and ready) using the
    driver's control/state files
Publishes sample counts, median, p90 and errors as one JSON object.
*/
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(join(fileURLToPath(import.meta.url), '../../..'));
const { chromium } = require('playwright');

const args = process.argv.slice(2);
function arg(name, fallback) {
  const index = args.indexOf(name);
  return index < 0 ? fallback : args[index + 1];
}
const variant = arg('--variant', 'small');
const mode = arg('--mode', 'direct');
const warmCount = Number(arg('--warm', 20));
const coldCount = Number(arg('--cold', 5));
const compareReloads = args.includes('--compare-reloads');
if (compareReloads && variant !== 'small') throw Error('Reload comparison requires the small fixture');
const editCount = Number(arg('--edits', 5));
const python = arg('--driver', join(dirname(fileURLToPath(import.meta.url)), '../.venv/bin/python'));
const executablePath = arg('--chromium', process.env.LECTURER_TEST_CHROMIUM);
const workdir = arg('--workdir') && resolve(arg('--workdir'));
const script = join(dirname(fileURLToPath(import.meta.url)), 'benchmark_publisher.py');

function stats(samples) {
  const ok = samples.filter(Number.isFinite).sort((a, b) => a - b);
  const count = ok.length;
  const center = count / 2;
  return { count, errors: samples.length - count,
    median: count ? (ok[Math.floor(center)] + ok[Math.ceil(center) - 1]) / 2 : null,
    p90: count ? ok[Math.ceil(0.9 * count) - 1] : null };
}

async function measure(page, marker) {
  await page.waitForFunction((text) => {
    const frame = document.querySelector('iframe');
    const win = frame?.contentWindow;
    const slide = frame?.contentDocument?.querySelector('.slides section.present');
    return win?.__benchmarkDeckReady && slide?.getBoundingClientRect().width > 0 &&
      (!text || slide.textContent.includes(text));
  }, marker, { timeout: 15000 });
  return page.evaluate(async () => {
    const win = document.querySelector('iframe').contentWindow;
    const paint = await new Promise(resolve => win.requestAnimationFrame(() =>
      win.requestAnimationFrame(() => resolve(Date.now()))));
    const resources = win.performance.getEntriesByType('resource').map(entry => ({
      path: new URL(entry.name).pathname.split('/').slice(-2).join('/'),
      start: entry.startTime, end: entry.responseEnd, transferBytes: entry.transferSize,
    }));
    const navigation = win.performance.getEntriesByType('navigation')[0];
    return { persistent: !!win.__benchmarkUpdated, readyAt: win.__benchmarkDeckReady, paintAt: paint,
      availabilityAt: window.__benchmarkAvailabilityAt ?? null,
      slide: win.LecturerDeck.getIndices(), frameResponseEnd: navigation.responseEnd,
      frameInteractive: navigation.domInteractive, resources };
  });
}

async function openAndMeasure(context, url) {
  const page = await context.newPage();
  const modelRequests = [];
  page.on('request', request => {
    if (new URL(request.url()).pathname.endsWith('/weight-model.bin'))
      modelRequests.push(Date.now());
  });
  const started = Date.now();
  try {
    await page.goto(url, { waitUntil: 'commit', timeout: 15000 });
    const open = Date.now() - started;
    const timing = await measure(page, null);
    return { open, ready: timing.readyAt - started, paint: timing.paintAt - started,
      availability: timing.availabilityAt === null ? null : timing.availabilityAt - started,
      modelRequestsBeforePaint: modelRequests.filter(at => at <= timing.paintAt).length, ...timing };
  } catch (error) {
    return { error: error.message };
  } finally {
    await page.close();
  }
}

async function prepareContext(browser) {
  const context = await browser.newContext();
  await context.addInitScript(() => {
    window.addEventListener('lecturer-ready', () => {
      window.__benchmarkDeckReady = performance.timeOrigin + performance.now();
    }, { once: true });
    window.addEventListener('lecturer-preview-updated', () => {
      window.__benchmarkDeckReady = performance.timeOrigin + performance.now();
      window.__benchmarkUpdated = true;
    });
    window.addEventListener('lecturer-availability', () => {
      window.__benchmarkAvailabilityAt = performance.timeOrigin + performance.now();
    }, { once: true });
  });
  return context;
}

async function editSamples(context, { url, control, state, editAnchorText }) {
  if (!editCount) return [];
  const page = await context.newPage();
  const results = [];
  try {
    await page.goto(url);
    await measure(page, null);
    await page.evaluate((anchor) => {
      const frame = document.querySelector('iframe');
      const deck = frame.contentWindow.LecturerDeck;
      const slide = Array.from(frame.contentDocument.querySelectorAll('.slides section.pub-slide'))
        .find(node => node.textContent.includes(anchor));
      if (!slide) throw Error('Edited fixture block is absent from the Presentation');
      const indices = deck.getIndices(slide);
      deck.slide(indices.h, indices.v);
    }, editAnchorText);
    for (let index = 0; index < editCount; index += 1) {
      const forceReload = compareReloads && index % 2 === 1;
      await page.evaluate(force => {
        const win = document.querySelector('iframe').contentWindow;
        win.__benchmarkUpdated = false;
        win.__benchmarkDeckReady = null;
        win.__originalDeck = win.LecturerDeck;
        if (force) win.LecturerSession.rebind = undefined;
      }, forceReload);
      writeFileSync(control, 'edit');
      let commit;
      const deadline = Date.now() + 30000;
      while (Date.now() < deadline) {
        const lines = existsSync(state) ? readFileSync(state, 'utf8').split('\n').slice(0, -1) : [];
        if (lines.length > index && lines[index]) { commit = JSON.parse(lines[index]); break; }
        await new Promise(resolve => setTimeout(resolve, 25));
      }
      if (!commit) throw Error('Driver did not commit the edit');
      const timing = await measure(page, commit.marker);
      const retained = await page.evaluate(() => {
        const win = document.querySelector('iframe').contentWindow;
        return win.__originalDeck === win.LecturerDeck;
      });
      if (compareReloads && (retained === forceReload || retained !== timing.persistent))
        throw Error('Unexpected deck replacement or missed persistent update');
      const commitToReady = timing.readyAt - commit.commitAt * 1000;
      results.push({ commitToReady, retained, processIo: commit.processIo, phases: commit.phases, driverAckSeconds: commit.ackSeconds,
        total: commit.ackSeconds * 1000 + commitToReady, ...timing });
    }
  } catch (error) {
    while (results.length < editCount) results.push({ error: error.message });
  } finally {
    await page.close();
  }
  return results;
}

async function run() {
  const driver = spawn(python, [script, '--performance', '--variant', variant, '--mode', mode,
    '--serve', ...(workdir ? ['--workdir', workdir] : [])], { cwd: dirname(script) });
  let browser;
  try {
    const descriptor = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(Error('Driver startup timed out')), 180000);
      const fail = error => { clearTimeout(timer); reject(error); };
      driver.once('error', fail);
      driver.once('exit', code => fail(Error('Driver exited with status ' + code)));
      driver.stderr.pipe(process.stderr);
      let output = '';
      driver.stdout.on('data', chunk => {
        output += chunk;
        if (output.includes('\n')) {
          clearTimeout(timer);
          try { resolve(JSON.parse(output.split('\n')[0])); } catch (error) { reject(error); }
        }
      });
    });
    browser = await chromium.launch({ headless: true, executablePath });
    const report = { variant, mode, cold: [], warm: [], edits: [] };
    for (let index = 0; index < coldCount; index += 1) {
      const context = await prepareContext(browser);
      report.cold.push(await openAndMeasure(context, descriptor.url));
      await context.close();
    }
    const context = await prepareContext(browser);
    if (warmCount) await openAndMeasure(context, descriptor.url);
    for (let index = 0; index < warmCount; index += 1)
      report.warm.push(await openAndMeasure(context, descriptor.url));
    report.edits = await editSamples(context, descriptor);
    console.log(JSON.stringify({
      variant, mode,
      cold: stats(report.cold.map(entry => entry.ready)),
      coldPaint: stats(report.cold.map(entry => entry.paint)),
      coldOpen: stats(report.cold.map(entry => entry.open)),
      warmReady: stats(report.warm.map(entry => entry.ready)),
      warmPaint: stats(report.warm.map(entry => entry.paint)),
      warmOpen: stats(report.warm.map(entry => entry.open)),
      warmAvailability: stats(report.warm.map(entry => entry.availability)),
      editCommitToReady: stats(report.edits.map(entry => entry.commitToReady)),
      editDriverAck: stats(report.edits.map(entry => entry.driverAckSeconds)),
      editTotal: stats(report.edits.map(entry => entry.total)),
      ...(compareReloads ? { comparison: Object.fromEntries([true, false].map(retained => {
        const edits = report.edits.filter(edit => edit.retained === retained);
        return [retained ? 'persistent' : 'reload', {
          commitToReady: stats(edits.map(edit => edit.commitToReady)),
          total: stats(edits.map(edit => edit.total)),
        }];
      })) } : {}),
      raw: report,
    }, null, 2));
    if ([...report.cold, ...report.warm, ...report.edits].some(entry => entry.error))
      process.exitCode = 1;
  } finally {
    if (browser) await browser.close();
    driver.kill('SIGINT');
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
