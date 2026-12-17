// App Components in generated Presentations, served as committed closures
// (interactive-app-components). The stand-in Apps of the test catalog cover
// mounting and a failed start. The built-in App "lecturer-demo" covers state
// that all occurrences of an App share and state that one occurrence keeps.
import {test, expect, chromium} from '@playwright/test';
import {execFileSync} from 'node:child_process';
import {mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {root} from '../runtime.mjs';
import {serveDirectory} from '../serve-directory.mjs';

const python = path.join(root, '.venv/bin/python');
let output, directories, browser;

test.beforeAll(async () => {
  test.setTimeout(180_000);
  output = await mkdtemp(path.join(tmpdir(), 'lecturer-app-components-'));
  directories = JSON.parse(execFileSync(python, ['tests/native/app_component_fixture.py', output],
    {cwd:root, env:{...process.env, PYTHONPATH:'tests/native:.'}, encoding:'utf8'}));
  browser = await chromium.launch({args:['--no-sandbox']});
});

test.afterAll(async () => {
  await browser?.close();
  // Generated trees are read-only; the app's own helper removes them.
  if (output) execFileSync(python, ['-c', 'import sys; from pathlib import Path; from app.artifacts.publisher import writable_tree_remove; writable_tree_remove(Path(sys.argv[1]))', output], {cwd:root});
});

/** Opens a committed Presentation and records page errors and every request. */
async function openDeck(directory, prepare) {
  const server = await serveDirectory(directory);
  const page = await browser.newPage({viewport:{width:1440, height:1000}});
  const errors = [], requests = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => requests.push(request.url()));
  await prepare?.(page);
  await page.goto(server.url + '/index.html');
  await page.waitForFunction(() => window.LecturerDeck?.isReady());
  return {page, server, errors, requests, close: async () => { await page.close(); await server.close(); }};
}

/** Navigates to the Slide of a placement and returns the placement's host. */
async function openPlacement(placement) {
  await placement.evaluate(node => {
    const {h, v} = LecturerDeck.getIndices(node.closest('section'));
    LecturerDeck.slide(h, v);
  });
  await expect(placement.locator('xpath=ancestor::section[1]')).toHaveClass(/present/);
  return placement.locator('.pub-component-host');
}

const slideIndex = page => page.evaluate(() => LecturerDeck.getIndices().h);
const samples = host => host.locator('.ld-experiment').evaluate(node => Number(node.dataset.samples));

test('stand-in Apps mount one instance per placement and keep a failed start local', async () => {
  for (const [app, count] of [['explainer', 4], ['simulator', 3]]) {
    const deck = await openDeck(directories[app]);
    try {
      const placements = deck.page.locator('.pub-app-component');
      await expect(placements).toHaveCount(count);
      for (let index = 0; index < count; index += 1) {
        const placement = placements.nth(index);
        const componentId = await placement.getAttribute('data-component-id');
        const host = await openPlacement(placement);
        await expect(host).toHaveText(`fixture-${app}: ${componentId}`);
        await expect(placement.locator('.pub-component-fallback')).toBeHidden();
        await expect(placement.locator('.pub-component-status')).toBeHidden();
      }
      expect(deck.errors).toEqual([]);
    } finally {
      await deck.close();
    }
  }

  // A start that rejects leaves the authored fallback and a status; the deck stays usable.
  const broken = await openDeck(directories.explainer, page => page.route('**/fixture-explainer/app/include.js',
    route => route.fulfill({contentType:'text/javascript', body:`export function initializeApp() {
      window.startupAttempts = (window.startupAttempts ?? 0) + 1;
      throw new Error('Fixture startup failure');
    }`})));
  try {
    const placement = broken.page.locator('.pub-app-component').first();
    await openPlacement(placement);
    await expect(placement.locator('.pub-component-status')).toContainText('Could not start fixture-explainer');
    await expect(placement.locator('.pub-component-fallback')).toBeVisible();
    await expect(placement.locator('.pub-component-host')).toBeEmpty();
    const before = await slideIndex(broken.page);
    await broken.page.evaluate(() => LecturerDeck.next());
    await expect.poll(() => slideIndex(broken.page)).toBeGreaterThan(before);
    expect(await broken.page.evaluate(() => window.startupAttempts)).toBe(1);
    expect(broken.errors).toEqual([]);
  } finally {
    await broken.close();
  }
});

test('the demonstration App shares one experiment between its occurrences', async () => {
  const deck = await openDeck(directories.demo);
  try {
    const {page} = deck;
    const controlsPlacement = page.locator('[data-component-id="experiment-controls"]');
    const histograms = page.locator('[data-component-id="experiment-histogram"]');
    const summaryPlacement = page.locator('[data-component-id="experiment-summary"]');
    await expect(page.locator('.pub-app-component')).toHaveCount(5);
    await expect(histograms).toHaveCount(3);

    // Only the visible occurrence is mounted when the deck opens.
    const controls = await openPlacement(controlsPlacement);
    await expect(controls.locator('.ld-controls')).toBeVisible();
    await expect(page.locator('.pub-component-host > *')).toHaveCount(1);
    const roll = controls.getByRole('button', {name:'Roll', exact:true});

    // Roll on one Slide and read the result on two others.
    await controls.getByRole('radio', {name:'2', exact:true}).check();
    for (let index = 0; index < 3; index += 1) await roll.click();
    await expect(controls.locator('.ld-counter')).toHaveText('3 / 300');
    const first = await openPlacement(histograms.nth(0));
    await expect(first.locator('.ld-histogram')).toHaveAttribute('data-samples', '3');
    await expect(histograms.nth(0).locator('.pub-component-fallback')).toBeHidden();
    const bars = await first.locator('.ld-bar').evaluateAll(nodes => nodes.map(
      node => [Number(node.dataset.sum), Number(node.dataset.count)]));
    expect(bars.map(([sum]) => sum)).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(bars.reduce((total, [, count]) => total + count, 0)).toBe(3);
    const summary = await openPlacement(summaryPlacement);
    await expect(summary.getByRole('status')).toHaveText('3 samples of 2 dice');
    await expect(summary.getByRole('row', {name:/Mean/}).getByRole('cell').last()).toHaveText('7.00');

    // Two histograms on one Slide show the same samples and keep their own display option.
    await openPlacement(controlsPlacement);
    for (let index = 0; index < 7; index += 1) await roll.click();
    const second = await openPlacement(histograms.nth(1));
    const third = histograms.nth(2).locator('.pub-component-host');
    await expect(second.locator('.ld-histogram')).toHaveAttribute('data-samples', '10');
    await expect(third.locator('.ld-histogram')).toHaveAttribute('data-samples', '10');
    await expect(second.getByLabel('Expected', {exact:true})).not.toBeChecked();
    await second.getByLabel('Expected', {exact:true}).check();
    await third.getByRole('button', {name:'Counts', exact:true}).click();
    await second.getByRole('slider').press('Home');
    await expect(second.locator('.ld-histogram')).toHaveAttribute('data-shown', '1');
    await expect(third.locator('.ld-histogram')).toHaveAttribute('data-shown', '10');
    await second.getByRole('button', {name:'Replay'}).click();
    await openPlacement(controlsPlacement);
    await roll.click();
    await openPlacement(histograms.nth(1));
    await expect(second.locator('.ld-histogram')).toHaveAttribute('data-display', 'shares');
    await expect(third.locator('.ld-histogram')).toHaveAttribute('data-display', 'counts');
    await expect(second.locator('.ld-histogram')).toHaveAttribute('data-samples', '11');
    await expect(third.locator('.ld-histogram')).toHaveAttribute('data-samples', '11');
    await expect(second.locator('.ld-expected')).toHaveCount(11);
    await expect(third.locator('.ld-expected')).toHaveCount(0);

    // Changing the number of dice clears the samples for every occurrence.
    await openPlacement(controlsPlacement);
    await controls.getByRole('radio', {name:'3', exact:true}).check();
    await expect(controls.locator('.ld-counter')).toHaveText('0 / 300');
    await openPlacement(summaryPlacement);
    await expect(summary.getByRole('status')).toHaveText('0 samples of 3 dice');
    await expect(summary.getByRole('row', {name:/Mean/}).getByRole('cell').last()).toHaveText('10.50');
    await expect(second.locator('.ld-bar')).toHaveCount(16);
    await expect(second.locator('.ld-histogram')).toHaveAttribute('data-samples', '0');
    await expect(second.locator('.ld-histogram')).toHaveAttribute('data-display', 'shares');

    // The App runs from its captured files alone.
    expect(deck.requests.filter(url => !url.startsWith(deck.server.url + '/'))).toEqual([]);
    expect(deck.errors).toEqual([]);
  } finally {
    await deck.close();
  }
});

test('only opted-in Components keep presentation keys until Escape', async () => {
  const deck = await openDeck(directories.simulator);
  try {
    const {page} = deck;
    const placements = page.locator('.pub-app-component');
    // Both Phase placements opt in. Sweep explicitly uses deck navigation.
    for (let index = 0; index < 3; index++) {
      const host = await openPlacement(placements.nth(index));
      await expect(host).toHaveText(/fixture-simulator/);
      await host.evaluate(node => {
        node.tabIndex = 0;
        node.dataset.keys = '';
        node.addEventListener('keydown', event => {
          node.dataset.keys += event.key;
          event.preventDefault();
          event.stopPropagation();
        });
        node.focus();
      });
      const slide = await slideIndex(page);
      if (index < 2) {
        for (const key of ['ArrowRight', 'Space', 'ArrowLeft']) await page.keyboard.press(key);
        await expect(host).toHaveAttribute('data-keys', 'ArrowRight ArrowLeft');
        expect(await slideIndex(page)).toBe(slide);
        await page.keyboard.press('Escape');
        await expect(host).not.toBeFocused();
        expect(await page.evaluate(() => LecturerDeck.isOverview())).toBe(false);
        await page.keyboard.press('ArrowRight');
        expect(await slideIndex(page)).toBe(slide + 1);
      } else {
        await page.keyboard.press('n');
        await page.keyboard.press('Shift+ArrowRight');
        await page.keyboard.press('ArrowLeft');
        await expect(host).toHaveAttribute('data-keys', 'nShiftArrowRight');
        expect(await slideIndex(page)).toBe(slide - 1);
      }
    }
    expect(deck.errors).toEqual([]);
  } finally {
    await deck.close();
  }
});

test('the demonstration App pauses automatic rolling and keeps navigation available', async () => {
  const deck = await openDeck(directories.demo);
  try {
    const {page} = deck;
    const controlsPlacement = page.locator('[data-component-id="experiment-controls"]');
    const controls = await openPlacement(controlsPlacement);
    const automatic = controls.locator('[data-action=automatic]');
    const roll = controls.getByRole('button', {name:'Roll', exact:true});

    await automatic.click();
    await expect(automatic).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => samples(controls)).toBeGreaterThanOrEqual(3);

    // No occurrence of the App is on the generated Slide: no samples are added there.
    const empty = page.locator('section.pub-slide').filter({hasNot:page.locator('.pub-app-component')}).first();
    await empty.evaluate(node => { const {h, v} = LecturerDeck.getIndices(node); LecturerDeck.slide(h, v); });
    await expect(empty).toHaveClass(/present/);
    const left = await samples(controls);
    await page.waitForTimeout(2000);
    expect(await samples(controls)).toBe(left);
    await openPlacement(controlsPlacement);
    await expect.poll(() => samples(controls)).toBeGreaterThan(left);

    await automatic.click();
    await expect(automatic).toHaveAttribute('aria-pressed', 'false');
    const stopped = await samples(controls);
    await page.waitForTimeout(600);
    expect(await samples(controls)).toBe(stopped);

    const slide = await slideIndex(page);
    await roll.click();
    await expect(roll).toBeFocused();
    await page.keyboard.press('Space');
    expect(await slideIndex(page)).toBe(slide + 1);
    await expect.poll(() => samples(controls)).toBe(stopped + 1);
    await page.keyboard.press('ArrowLeft');
    expect(await slideIndex(page)).toBe(slide);
    await controls.getByRole('radio').first().check();
    await page.keyboard.press('ArrowRight');
    await expect(controls.getByRole('radio').nth(1)).toBeChecked();
    await controls.evaluate(host => host.append(document.createElement('input')));
    const input = controls.getByRole('textbox');
    await input.fill('ab');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Space');
    await expect(input).toHaveValue('a b');
    expect(await slideIndex(page)).toBe(slide);
    await roll.focus();
    await page.keyboard.press('Enter');
    await expect.poll(() => samples(controls)).toBe(1);
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => slideIndex(page)).toBe(slide + 1);
    expect(deck.errors).toEqual([]);
  } finally {
    await deck.close();
  }
});

test('rolls fall into matching stacks, zoom out and settle on navigation', async () => {
  const deck = await openDeck(directories.demo);
  try {
    const {page} = deck;
    const placement = page.locator('[data-component-id="experiment-controls"]');
    const controls = await openPlacement(placement);
    const plot = controls.locator('.ld-stacks');
    const rows = plot.locator('.ld-row');
    const batch = controls.locator('[data-action="roll-100"]');
    const roll = controls.locator('[data-action="roll"]');
    const reset = controls.locator('[data-action="reset"]');
    const scale = () => rows.first().evaluate(g => g.getCTM().d);

    await roll.click();
    await expect(rows).toHaveCount(1);
    const tray = controls.locator('.ld-stage');
    await expect(tray.locator('canvas')).toBeVisible();
    await expect(tray).toHaveAttribute('data-top', /^[1-6],[1-6]$/);
    expect(await tray.getAttribute('data-top')).toBe(await rows.first().locator('.ld-die')
      .evaluateAll(dice => dice.map(die => die.querySelectorAll('circle').length).join(',')));
    await expect(plot).toHaveAttribute('data-landed', 'true');
    const before = await scale();
    await batch.click();
    await expect(plot).toHaveAttribute('data-landed', 'false');
    await expect(rows).toHaveCount(101);
    await expect(plot).toHaveAttribute('data-landed', 'true');
    expect(await scale()).toBeLessThan(before);
    const sums = await rows.evaluateAll(nodes => nodes.map(node => ({
      sum: Number(node.dataset.sum), pips: node.querySelectorAll('circle').length,
    })));
    expect(sums.every(row => row.pips === row.sum)).toBe(true);
    const histogram = await openPlacement(page.locator('[data-component-id="experiment-histogram"]').first());
    const counts = await histogram.locator('.ld-bar').evaluateAll(nodes => nodes.map(node => Number(node.dataset.count)));
    expect(counts).toEqual(Array.from({length:11}, (_, i) => sums.filter(row => row.sum === i + 2).length));

    await openPlacement(placement);
    await batch.click();
    await expect(batch).toHaveText('Roll 99');
    await openPlacement(page.locator('[data-component-id="experiment-summary"]'));
    await openPlacement(placement);
    await expect(rows).toHaveCount(201);
    await expect(plot).toHaveAttribute('data-landed', 'true');
    await batch.click();
    await expect(roll).toBeDisabled();
    await expect(controls.locator('[data-action="automatic"]')).toBeDisabled();
    await expect(controls.locator('.ld-counter')).toHaveText('300 / 300');
    await reset.click();
    await expect(rows).toHaveCount(0);
    await expect(plot).toHaveAttribute('data-landed', 'true');
    await expect(roll).toBeEnabled();

    await page.emulateMedia({reducedMotion:'reduce'});
    await controls.getByRole('radio', {name:'3', exact:true}).check();
    await batch.click();
    expect(await rows.count()).toBe(100);
    expect(await plot.getAttribute('data-landed')).toBe('true');
    await expect(plot.locator('.ld-lane')).toHaveCount(16);
    await controls.getByRole('radio', {name:'1', exact:true}).check();
    await expect(rows).toHaveCount(0);
    await expect(plot.locator('.ld-lane')).toHaveCount(6);
    expect(deck.errors).toEqual([]);
  } finally {
    await deck.close();
  }
});
