// Screenshots of the Lecturer desktop app. The app runs in a nested X server
// (Xephyr) with a home directory of its own, is connected to the Logseq that
// holds the Demo graph, and generates the tour, so the scenes show a real run.
// The nested server keeps every other window of the desktop out of a picture.
import { execFile, spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { selects } from './manifest.mjs';
import { repositoryRoot } from './source.mjs';

const run = promisify(execFile);
const appRoot = path.join(repositoryRoot, 'apps/lecturer-app');
const script = fileURLToPath(new URL('./capture_app.py', import.meta.url));
const TOKEN_VARIABLE = 'LECTURER_DEMO_TOKEN';
const SCREEN = '1280x900';
// The isolated Logseq serves its HTTP API on another port in every run. The app
// reaches it through this local port, so the address in a scene stays the same.
const RELAY_PORT = 12399;

export const APP_SCENES = [
  { file: 'app-publish.png', scheme: 'light', scene: 'The Publish tab of the Lecturer app with the tour selected' },
  { file: 'app-publish-running.png', scheme: 'light', scene: 'The Publish tab during a generation, with the progress' },
  { file: 'app-problems.png', scheme: 'light', scene: 'The Problems tab after a generation of the tour' },
  { file: 'app-artifacts.png', scheme: 'light', scene: 'The Artifacts tab with the generated tour' },
  { file: 'app-settings-connection.png', scheme: 'light', scene: 'Settings, page Connection' },
  { file: 'app-settings-appearance.png', scheme: 'light', scene: 'Settings, page Appearance' },
  { file: 'app-http-api-help.png', scheme: 'light', scene: 'The help window Set up the Logseq HTTP API' },
  { file: 'app-publish-dark.png', scheme: 'dark', scene: 'The Publish tab in the dark colour scheme' },
];

const pause = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));

/** Starts a nested X server on a free display and returns `{display, stop}`. */
async function startDisplay() {
  if (!process.env.DISPLAY) throw new Error('The app scenes need a graphical session: the nested X server Xephyr opens a window in it.');
  for (let number = 77; number < 97; number += 1) {
    try { await fs.access(`/tmp/.X11-unix/X${number}`); continue; } catch { /* the display is free */ }
    const display = `:${number}`;
    let child;
    try { child = spawn('Xephyr', [display, '-screen', SCREEN, '-noreset', '-nolisten', 'tcp', '-title', 'Lecturer demo capture'], { stdio: 'ignore' }); }
    catch (error) { throw new Error(`The app scenes need the nested X server Xephyr: ${error.message}`); }
    const failed = new Promise(resolve => { child.once('error', error => resolve(error)); child.once('exit', code => resolve(new Error(`Xephyr ended with exit code ${code}.`))); });
    const stop = async () => { if (child.exitCode === null) { child.kill('SIGTERM'); await Promise.race([new Promise(resolve => child.once('exit', resolve)), pause(3000)]); } };
    const deadline = Date.now() + 15_000;
    while (Date.now() < deadline) {
      const ready = await Promise.race([run('xdpyinfo', ['-display', display], { timeout: 5000 }).then(() => true, () => false), failed]);
      if (ready === true) return { display, stop };
      if (ready instanceof Error) {
        if (ready.code === 'ENOENT') throw new Error('The app scenes need the nested X server Xephyr (package xserver-xephyr) and xdpyinfo.');
        break;
      }
      await pause(250);
    }
    await stop();
  }
  throw new Error('No nested X server could be started for the app scenes.');
}

/**
 * Forwards connections on the fixed local port to the HTTP API at `url` and
 * returns `{url, stop}`. If the port is taken, the scenes show the address of
 * this run and `url` is returned unchanged.
 */
async function relay(url, log) {
  const target = new URL(url);
  const sockets = new Set();
  const server = net.createServer(client => {
    const upstream = net.connect(Number(target.port), target.hostname);
    for (const socket of [client, upstream]) { sockets.add(socket); socket.on('close', () => sockets.delete(socket)); socket.on('error', () => socket.destroy()); }
    client.pipe(upstream); upstream.pipe(client);
  });
  const listening = await new Promise(resolve => { server.once('error', () => resolve(false)); server.listen(RELAY_PORT, '127.0.0.1', () => resolve(true)); });
  if (!listening) { log(`Port ${RELAY_PORT} is in use; the scenes show the address ${url} of this run.`); return { url, stop: async () => {} }; }
  const fixed = new URL(url); fixed.port = String(RELAY_PORT);
  return { url: fixed.href, stop: async () => { for (const socket of sockets) socket.destroy(); await new Promise(resolve => server.close(resolve)); } };
}

/**
 * Takes the app scenes and returns `[{file, scene, surface: 'app', data}]`.
 * `host` is the open Demo graph with its HTTP API started; `work` is a
 * directory that the caller removes afterwards.
 */
export async function captureApp(host, report, { only = null, log = () => {}, work } = {}) {
  const scenes = APP_SCENES.filter(scene => selects(only, scene.file));
  if (!scenes.length) return [];
  const publication = 'Logseq Lecturer tour';
  if (!report.publications.some(item => item.title === publication)) throw new Error(`The Demo graph has no Lecture "${publication}".`);
  const python = path.join(appRoot, '.venv/bin/python');
  const output = path.join(work, 'scenes');
  const { display, stop } = await startDisplay();
  const api = await relay(host.api.url, log);
  try {
    for (const scheme of ['light', 'dark']) {
      const names = scenes.filter(scene => scene.scheme === scheme).map(scene => scene.file);
      if (!names.length) continue;
      log(`App scenes in the ${scheme} colour scheme: ${names.join(', ')}`);
      const args = ['-I', script, '--output', output, '--home', path.join(work, `home-${scheme}`), '--url', api.url,
        '--token-env', TOKEN_VARIABLE, '--scheme', scheme, '--scenes', names.join(','), '--publication', publication];
      try {
        const { stderr } = await run(python, args, {
          cwd: appRoot, timeout: 900_000, maxBuffer: 32 * 1024 * 1024,
          env: { ...process.env, DISPLAY: display, PYTHONPATH: '', PYTHONSAFEPATH: '1', [TOKEN_VARIABLE]: host.api.token },
        });
        for (const line of stderr.split('\n')) if (/^Scene /.test(line)) log(line);
      } catch (error) {
        throw new Error(`The app scenes failed in the ${scheme} colour scheme:\n${(error.stderr ?? error.message).slice(-4000)}`);
      }
    }
  } finally { await api.stop(); await stop(); }
  const captures = [];
  for (const scene of scenes) captures.push({ file: scene.file, scene: scene.scene, surface: 'app', data: await fs.readFile(path.join(output, scene.file)) });
  return captures;
}
