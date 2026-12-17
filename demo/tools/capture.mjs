// Capture demo screenshots: brings the Demo graph up to date, takes the scenes of
// the plugin, the app and the generated Presentation, and takes every capture
// whose pixels differ from the stored file into demo/graph/assets/screenshots.
//
//   node demo/tools/capture.mjs [--only <text>] [--surface plugin|app|presentation] [--keep <directory>]
//
// --only limits the run to the scenes whose file name contains the text, or one
// of several texts separated by commas;
// --keep also writes every capture, changed or not, into the directory.
// When a plugin scene fails, --keep also receives the Logseq window of that moment.
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildGraph } from './build-graph.mjs';
import { startHttpApi } from './host.mjs';
import { capturePlugin, PLUGIN_SCENES } from './capture-plugin.mjs';
import { capturePresentation, PRESENTATION_SCENES } from './capture-preview.mjs';
import { captureApp, APP_SCENES } from './capture-app.mjs';
import { SETUP_SCENES } from './capture-setup.mjs';
import { generateInto, outputDirectory } from './generate.mjs';
import { selects, updateManifest } from './manifest.mjs';
import { repositoryRoot, loadSource } from './source.mjs';

export const screenshotDirectory = path.join(repositoryRoot, 'demo/graph/assets/screenshots');
export const ALL_SCENES = [...PLUGIN_SCENES, ...SETUP_SCENES, ...APP_SCENES, ...PRESENTATION_SCENES];

/** The product version and the pinned Logseq version, as the manifest records them. */
export async function versions() {
  const release = JSON.parse(await fs.readFile(path.join(repositoryRoot, 'apps/lecturer-plugin/tests/e2e/logseq-release.json'), 'utf8'));
  return { productVersion: (await fs.readFile(path.join(repositoryRoot, 'VERSION'), 'utf8')).trim(), logseqVersion: release.tag };
}

/** Runs the Setup scenes in a process of its own, because they need a harness profile without a schema. */
function captureSetup(directory, { only, log }) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [fileURLToPath(new URL('./capture-setup.mjs', import.meta.url)), directory, ...(only ? ['--only', only] : [])],
      { stdio: ['ignore', 'inherit', 'inherit'], env: { ...process.env, LECTURER_DEMO_PROFILE: 'lecturer-demo-setup' } });
    child.on('error', reject);
    child.on('exit', async code => {
      if (code !== 0) { reject(new Error(`The Setup scenes ended with exit code ${code}.`)); return; }
      const captures = [];
      for (const scene of SETUP_SCENES.filter(item => selects(only, item.file)))
        captures.push({ file: scene.file, scene: scene.scene, surface: 'plugin', data: await fs.readFile(path.join(directory, scene.file)) });
      log(`Setup scenes: ${captures.map(capture => capture.file).join(', ')}`);
      resolve(captures);
    });
  });
}

export async function captureScreenshots({ only = null, surface = null, keep = null, log = () => {} } = {}) {
  const wanted = name => !surface || surface === name;
  const scenes = list => list.filter(scene => selects(only, scene.file));
  const work = await fs.mkdtemp(path.join(os.tmpdir(), 'lecturer-demo-capture-'));
  const captures = [];
  try {
    if (wanted('plugin') && scenes(SETUP_SCENES).length) captures.push(...await captureSetup(path.join(work, 'setup'), { only, log }));
    const needsHost = (wanted('plugin') && scenes(PLUGIN_SCENES).length) || (wanted('app') && scenes(APP_SCENES).length) || (wanted('presentation') && scenes(PRESENTATION_SCENES).length);
    if (needsHost) {
      const source = await loadSource();
      await buildGraph({
        log,
        afterBuild: async (host, report, context) => {
          if (wanted('plugin') && scenes(PLUGIN_SCENES).length) await capturePlugin(host, source, { only, log, into: captures, failure: keep ? path.join(keep, 'failure-plugin.png') : null });
          if ((wanted('app') && scenes(APP_SCENES).length) || (wanted('presentation') && scenes(PRESENTATION_SCENES).length)) {
            await startHttpApi(host);
            // The app scenes and the Presentation scenes show the output of this very graph.
            const generated = await generateInto(host, report, context, { output: outputDirectory, log });
            if (wanted('app') && scenes(APP_SCENES).length) captures.push(...await captureApp(host, report, { only, log, work: path.join(work, 'app'), output: path.join(work, 'app-output') }));
            if (wanted('presentation') && scenes(PRESENTATION_SCENES).length) captures.push(...await capturePresentation(generated.generate.result.publications, { only, log }));
          }
        },
      });
    }
    const complete = !only && !surface;
    const result = await updateManifest(screenshotDirectory, captures, await versions(), { prune: complete });
    return { ...result, captured: captures.map(capture => capture.file) };
  } finally {
    // The kept copies are written after a failure as well, so the scenes taken so far can be looked at.
    if (keep) {
      await fs.mkdir(keep, { recursive: true });
      for (const capture of captures) await fs.writeFile(path.join(keep, capture.file), capture.data);
    }
    await fs.rm(work, { recursive: true, force: true });
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const value = name => { const index = args.indexOf(name); return index >= 0 ? args[index + 1] : null; };
  try {
    const result = await captureScreenshots({ only: value('--only'), surface: value('--surface'), keep: value('--keep'), log: line => console.error(line) });
    console.log(`Captured ${result.captured.length} scenes: ${result.added.length} added, ${result.replaced.length} replaced, ${result.unchanged.length} unchanged, ${result.removed.length} removed.`);
    for (const name of [...result.added, ...result.replaced]) console.log(`  ${path.relative(process.cwd(), path.join(screenshotDirectory, name))}`);
  } catch (error) {
    console.error(error.stack ?? error.message);
    process.exit(1);
  }
}
