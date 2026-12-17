// The Setup scenes of the plugin before and during the installation of the
// Lecturer schema. They need a graph without the schema, so this file runs as a
// process of its own with a harness profile that it creates anew on every run.
//
//   LECTURER_DEMO_PROFILE=lecturer-demo-setup node capture-setup.mjs <directory> [--only <text>]
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { selects } from './manifest.mjs';
import { repositoryRoot } from './source.mjs';

export const SETUP_PROFILE = 'lecturer-demo-setup';
export const SETUP_SCENES = [
  { file: 'plugin-setup-review.png', scene: 'The review of an installation in Setup, before Install now' },
  { file: 'plugin-setup-progress.png', scene: 'Setup during the installation, with the progress' },
];

const pause = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));

async function captureSetupScenes(directory, { only = null } = {}) {
  if (process.env.LECTURER_DEMO_PROFILE !== SETUP_PROFILE) throw new Error(`The Setup scenes run with LECTURER_DEMO_PROFILE=${SETUP_PROFILE}; they remove that profile before they start.`);
  const { withDemoGraph, demoProfile } = await import('./host.mjs');
  process.env.LOGSEQ_E2E_PROFILE = demoProfile();
  const { profileRoot } = await import(pathToFileURL(path.join(repositoryRoot, 'apps/lecturer-plugin/tests/e2e/runtime.mjs')).href);
  if (!path.basename(profileRoot).endsWith(`-${SETUP_PROFILE}`)) throw new Error(`Refusing to remove ${profileRoot}: it is not the profile of the Setup scenes.`);
  await fs.rm(profileRoot, { recursive: true, force: true });
  await fs.mkdir(directory, { recursive: true });
  const wanted = file => selects(only, file);
  await withDemoGraph('Lecturer Setup', async ({ frame, window: page }) => {
    await frame.evaluate(() => window.logseq.showMainUI());
    await frame.waitForFunction(() => { const text = document.getElementById('setup-status-title')?.textContent ?? ''; return text && !/^Connecting/.test(text); }, undefined, { timeout: 60_000 });
    const primary = frame.locator('#setup-primary');
    await primary.waitFor({ state: 'visible', timeout: 30_000 });
    if (await primary.getAttribute('data-action') !== 'review') throw new Error(`Setup offers "${(await primary.innerText()).trim()}" in a new graph; the scenes expect the review of an installation.`);
    await primary.click();
    await frame.locator('#confirm-install').waitFor({ state: 'visible', timeout: 180_000 });
    // Logseq shows its indexing of the new graph in the toolbar for a moment.
    await page.getByText(/^Indexing/).first().waitFor({ state: 'hidden', timeout: 120_000 }).catch(() => {});
    await page.mouse.move(2, 400);
    await pause(800);
    if (wanted('plugin-setup-review.png')) await page.screenshot({ path: path.join(directory, 'plugin-setup-review.png') });
    if (wanted('plugin-setup-progress.png')) {
      await frame.locator('#confirm-install').click();
      await frame.locator('#install-progress').waitFor({ state: 'visible', timeout: 30_000 });
      // The scene shows a bar that has moved; the installation itself is not awaited.
      await frame.waitForFunction(() => Number(document.getElementById('install-progress-bar')?.value ?? 0) > 0, undefined, { timeout: 120_000 }).catch(() => {});
      await pause(6000);
      await page.mouse.move(2, 400);
      await page.screenshot({ path: path.join(directory, 'plugin-setup-progress.png') });
    }
  }, { name: 'demo-setup-scenes' });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;
  try { await captureSetupScenes(path.resolve(args[0]), { only }); }
  catch (error) { console.error(error.stack ?? error.message); process.exit(1); }
}
