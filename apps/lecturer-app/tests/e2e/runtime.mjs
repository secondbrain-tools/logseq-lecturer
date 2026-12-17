import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash, randomUUID, randomBytes } from 'node:crypto';
import net from 'node:net';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { _electron as electron } from '@playwright/test';

const exec = promisify(execFile);
export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const cacheRoot = path.join(root, '.cache/logseq-e2e');
export const release = JSON.parse(await fs.readFile(new URL('./logseq-release.json', import.meta.url), 'utf8'));
const baseline = JSON.parse(await fs.readFile(new URL('./input-baseline.json', import.meta.url), 'utf8'));
export const inputManifestPath = path.resolve(process.env.LOGSEQ_INPUT_MANIFEST || path.join(root, baseline.manifest));
const selectedInputs = JSON.parse(await fs.readFile(inputManifestPath, 'utf8'));
if (!process.env.LOGSEQ_INPUT_MANIFEST && selectedInputs.inputFingerprint !== baseline.inputFingerprint)
  throw new Error('Selected input manifest differs from the explicitly activated baseline');
export const outputRoot = path.join(root, 'output/playwright/native');
const profileLabel = process.env.LOGSEQ_E2E_PROFILE || '';
if (profileLabel && !/^[a-zA-Z0-9_-]+$/.test(profileLabel)) throw new Error('LOGSEQ_E2E_PROFILE must be a simple profile label');
export const profileRoot = path.join(cacheRoot, `profile-${release.sha256.slice(0, 16)}-${selectedInputs.inputFingerprint.slice(0, 16)}${profileLabel ? '-' + profileLabel : ''}`);
export const extensionRoot = path.resolve(process.env.LOGSEQ_E2E_EXTENSION || path.join(root, '../lecturer-plugin'));
export const defaultAppImage = path.join(cacheRoot, 'app', release.sha256, 'Logseq.AppImage');
export const sha256 = data => createHash('sha256').update(data).digest('hex');
export const writeJson = async (file, data) => {
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, JSON.stringify(data, null, 2) + '\n');
};

export async function prepare() {
  if (process.platform !== 'linux' || process.arch !== 'x64') throw new Error('The pinned host asset currently targets Linux x64');
  const input = path.resolve(process.env.LOGSEQ_APPIMAGE || defaultAppImage);
  try { await fs.access(input); }
  catch {
    if (process.env.LOGSEQ_APPIMAGE) throw new Error(`Configured AppImage missing: ${input}`);
    console.log(`Downloading official Logseq ${release.tag}: ${release.url}`);
    const response = await fetch(release.url, { signal: AbortSignal.timeout(180_000) });
    if (!response.ok) throw new Error(`Logseq download failed: HTTP ${response.status}`);
    const bytes = Buffer.from(await response.arrayBuffer());
    if (sha256(bytes) !== release.sha256) throw new Error('Official Logseq asset hash mismatch');
    await fs.mkdir(path.dirname(input), { recursive: true });
    await fs.writeFile(input, bytes, { mode: 0o755 });
  }
  const imageBytes = await fs.readFile(input);
  const imageHash = sha256(imageBytes);
  if (imageHash !== release.sha256) throw new Error(`Logseq asset must match the pinned current release ${release.tag}; received ${imageHash}`);
  const install = path.join(cacheRoot, 'app', imageHash);
  const executablePath = path.join(install, 'squashfs-root/AppRun');
  await fs.mkdir(install, { recursive: true });
  const image = path.join(install, 'Logseq.AppImage');
  try { await fs.access(executablePath); }
  catch {
    await fs.writeFile(image, imageBytes, { mode: 0o755 });
    // Extraction runs only our private copy; no FUSE or mutation of the source cache.
    const env = { ...process.env };
    delete env.DEBUG;
    await exec(image, ['--appimage-extract'], { cwd: install, timeout: 120_000, maxBuffer: 16 * 1024 * 1024, env });
  }
  const manifest = JSON.parse(await fs.readFile(inputManifestPath, 'utf8'));
  if (manifest.inputFingerprint !== selectedInputs.inputFingerprint) throw new Error('Input baseline changed during test setup');
  const candidatePath = process.env.LOGSEQ_RELEASE_CANDIDATE;
  if (candidatePath) {
    const candidate = JSON.parse(await fs.readFile(candidatePath, 'utf8'));
    const pkg = JSON.parse(await fs.readFile(path.join(extensionRoot, 'package.json'), 'utf8'));
    const build = JSON.parse(await fs.readFile(path.join(extensionRoot, 'dist/BUILD.json'), 'utf8'));
    if (pkg.version !== candidate.version || pkg.logseq.id !== 'logseq-lecturer' ||
        build.fingerprint !== candidate.pluginBuild ||
        sha256(await fs.readFile(path.join(extensionRoot, pkg.main))) !== candidate.pluginBundleSha256)
      throw new Error('Release plugin differs from exact candidate bytes');
  } else {
    for (const entry of manifest.repositories.extension.files) {
      if (sha256(await fs.readFile(path.join(extensionRoot, entry.path))) !== entry.sha256)
        throw new Error(`Reviewed extension input changed: ${entry.path}`);
    }
  }
  const pluginDir = path.join(cacheRoot, 'plugins', manifest.inputFingerprint);
  for (const filename of ['package.json', 'dist/index.js', 'dist/BUILD.json']) {
    const target = path.join(pluginDir, filename);
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.copyFile(path.join(extensionRoot, filename), target);
  }
  const homeDir = path.join(profileRoot, 'home');
  const xdgDir = path.join(profileRoot, 'config');
  const userDataDir = path.join(profileRoot, 'electron');
  for (const dir of [homeDir, xdgDir, userDataDir, outputRoot]) await fs.mkdir(dir, { recursive: true });
  const preferences = path.join(homeDir, '.logseq/preferences.json');
  // This file belongs exclusively to this harness; never copy a personal profile.
  await writeJson(preferences, { theme: 'light', externals: [pluginDir] });
  const config = { executablePath, imageHash, release, inputFingerprint: manifest.inputFingerprint,
    homeDir, xdgDir, userDataDir, pluginDir, graphName: 'Lecturer Migration Test' };
  await writeJson(path.join(cacheRoot, 'runtime.json'), config);
  return config;
}

export function launchEnv(config) {
  const env = { ...process.env, APPDIR: path.dirname(config.executablePath),
    HOME: config.homeDir, XDG_CONFIG_HOME: config.xdgDir,
    XDG_DATA_HOME: path.join(profileRoot, 'data'), XDG_CACHE_HOME: path.join(profileRoot, 'cache') };
  delete env.ELECTRON_RUN_AS_NODE;
  // In a Wayland session the pinned host can spin on the compositor socket without opening a window;
  // the isolated child therefore uses the X display that the README requires.
  if (env.DISPLAY) { delete env.WAYLAND_DISPLAY; env.XDG_SESSION_TYPE = 'x11'; }
  // The harness selects host labels by their English text; the child never follows the machine's language.
  env.LANG = 'en_US.UTF-8'; env.LANGUAGE = 'en_US'; delete env.LC_ALL; delete env.LC_MESSAGES;
  delete env.DEBUG;
  return env;
}

export async function saveDiagnostic(page, name, error) {
  await fs.mkdir(outputRoot, { recursive: true });
  const diagnostic = { error: error?.stack || String(error), time: new Date().toISOString() };
  if (page && !page.isClosed()) {
    diagnostic.url = page.url();
    diagnostic.text = await page.locator('body').innerText({ timeout: 3_000 }).catch(String);
    diagnostic.frames = await Promise.all(page.frames().map(async frame => ({ url: frame.url(),
      startup: await frame.evaluate(() => window.__logseqLecturer?.events).catch(String) })));
    await page.screenshot({ path: path.join(outputRoot, `${name}.png`), timeout: 5_000 }).catch(() => {});
    await fs.writeFile(path.join(outputRoot, `${name}.html`), await page.content().catch(String));
  }
  await writeJson(path.join(outputRoot, `${name}.json`), diagnostic);
}

async function closeApp(app, childProcess) {
  let timer;
  try {
    await Promise.race([app.close(), new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('Electron shutdown timed out')), 8_000);
    })]);
    clearTimeout(timer);
    if(childProcess.exitCode===null && childProcess.signalCode===null){
      await Promise.race([new Promise(resolve=>childProcess.once('exit',resolve)),new Promise((_,reject)=>{
        timer=setTimeout(()=>reject(new Error('Electron process exit timed out')),8_000);
      })]);
    }
  } catch {
    if (childProcess.exitCode !== null || childProcess.signalCode !== null) return;
    // Only terminate descendants of the process this invocation launched.
    const pid = childProcess.pid;
    const rows = (await exec('ps', ['-eo', 'pid=,ppid=']).catch(() => ({ stdout: '' }))).stdout;
    const pairs = rows.trim().split('\n').map(line => line.trim().split(/\s+/).map(Number));
    const owned = new Set([pid]);
    for (let changed = true; changed;) {
      changed = false;
      for (const [child, parent] of pairs) if (owned.has(parent) && !owned.has(child)) { owned.add(child); changed = true; }
    }
    for (const child of [...owned].reverse()) { try { process.kill(child, 'SIGKILL'); } catch {} }
  } finally { clearTimeout(timer); }
}

async function closeOwnedDbWorkers(config) {
  // DB 2.0.2 may detach its worker from the UI process. Descendant-only cleanup
  // misses it and its inherited pipes keep failed CLI runs alive. Match the
  // exact owned binary, script and profile argument before terminating it.
  const owned = [];
  for (const entry of await fs.readdir('/proc')) {
    if (!/^\d+$/.test(entry)) continue;
    let args;
    try { args = (await fs.readFile(`/proc/${entry}/cmdline`, 'utf8')).split('\0').filter(Boolean); }
    catch { continue; }
    const rootIndex = args.indexOf('--root-dir');
    if (args[0] === path.join(path.dirname(config.executablePath), 'logseq') &&
        args[1]?.endsWith('/js/db-worker-node.js') && rootIndex >= 0 &&
        args[rootIndex + 1] === path.join(config.homeDir, 'logseq')) owned.push(Number(entry));
  }
  for (const pid of owned) { try { process.kill(pid, 'SIGTERM'); } catch {} }
  const deadline = Date.now() + 3_000;
  let alive = [...owned];
  while (alive.length && Date.now() < deadline) {
    alive = alive.filter(pid => { try { process.kill(pid, 0); return true; } catch { return false; } });
    if (alive.length) await new Promise(resolve => setTimeout(resolve, 50));
  }
  for (const pid of alive) { try { process.kill(pid, 'SIGKILL'); } catch {} }
  return owned;
}

async function acquireLease() {
  await fs.mkdir(cacheRoot, { recursive: true });
  const lock = path.join(cacheRoot, 'host.lock');
  const token = randomUUID();
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const file = await fs.open(lock, 'wx', 0o600);
      await file.writeFile(JSON.stringify({ pid: process.pid, token })); await file.close();
      return async () => {
        const current = JSON.parse(await fs.readFile(lock, 'utf8'));
        if (current.token === token) await fs.unlink(lock);
      };
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
      const owner = JSON.parse(await fs.readFile(lock, 'utf8'));
      try { process.kill(owner.pid, 0); }
      catch (error) {
        if (error.code === 'ESRCH') { await fs.unlink(lock); continue; }
        throw error;
      }
      throw new Error(`Isolated Logseq is already leased by process ${owner.pid}`);
    }
  }
  throw new Error('Could not acquire the isolated Logseq lease');
}

async function configureApi(config) {
  const port = await new Promise((resolve, reject) => {
    const server = net.createServer(); server.on('error', reject);
    server.listen(0, '127.0.0.1', () => { const port = server.address().port; server.close(() => resolve(port)); });
  });
  const token = randomBytes(32).toString('hex');
  const file = path.join(config.userDataDir, 'configs.edn');
  const previous = await fs.readFile(file).catch(error => { if (error.code !== 'ENOENT') throw error; return null; });
  await fs.writeFile(file, `{:server/host "127.0.0.1" :server/port ${port} :server/autostart true :server/tokens ["${token}"]}\n`, { mode: 0o600 });
  config.api = { url: `http://127.0.0.1:${port}/api`, token };
  return async () => { if (previous) await fs.writeFile(file, previous); else await fs.unlink(file).catch(() => {}); };
}

export async function withHost(fn, { name = 'host', server = false } = {}) {
  const releaseLease = await acquireLease();
  let config, restoreApi;
  let app, page, childProcess;
  const log = [];
  try {
    config = await prepare();
    if (server) restoreApi = await configureApi(config);
    app = await electron.launch({ executablePath: config.executablePath,
      args: [`--user-data-dir=${config.userDataDir}`, '--no-sandbox', '--disable-gpu', '--disable-software-rasterizer'],
      env: launchEnv(config), cwd: cacheRoot, timeout: 45_000 });
    childProcess = app.process();
    for (const stream of [childProcess.stdout, childProcess.stderr]) stream?.on('data', chunk => log.push(chunk.toString()));
    // A restored DB graph can replace the initial window while it loads.
    // Bind to a live loaded application window, with one bounded startup budget.
    const startupDeadline=Date.now()+45_000;
    while(Date.now()<startupDeadline){
      const candidate=app.windows().find(window=>!window.isClosed()) || await app.waitForEvent('window',{timeout:Math.max(1,startupDeadline-Date.now())});
      try{
        await candidate.waitForLoadState('domcontentloaded',{timeout:Math.max(1,startupDeadline-Date.now())});
        if(candidate.isClosed())continue;
        page=candidate;break;
      }catch(error){if(candidate.isClosed())continue;throw error;}
    }
    if(!page)throw new Error('No live Logseq window loaded before startup deadline');
    page.on('console', message => log.push(`[${message.type()}] ${message.text()}\n`));
    page.on('pageerror', error => log.push(`[pageerror] ${error.stack}\n`));
    page.on('requestfailed', request => log.push(`[requestfailed] ${request.url()} ${request.failure()?.errorText}\n`));
    await app.context().tracing.start({ screenshots: true, snapshots: true });
    return await fn({ app, page, config });
  } catch (error) {
    await saveDiagnostic(page, name, error);
    throw error;
  } finally {
    try {
      if (app) {
        let timer;
        try {
          await Promise.race([app.context().tracing.stop({ path: path.join(outputRoot, `${name}-trace.zip`) }),
            new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('Trace shutdown timed out')), 10_000); })]);
        } catch {} finally {
          clearTimeout(timer);
          await closeApp(app, childProcess);
          const workers = await closeOwnedDbWorkers(config);
          log.push(`[cleanup] terminated owned DB workers: ${workers.join(', ')}\n`);
          childProcess.stdout?.destroy(); childProcess.stderr?.destroy();
        }
      }
      await fs.mkdir(outputRoot, { recursive: true });
      // Never retain the ephemeral HTTP credential, even if a host logs it.
      const contents = log.join('');
      await fs.writeFile(path.join(outputRoot, `${name}.log`), config?.api?.token ? contents.replaceAll(config.api.token, '[redacted]') : contents);
    } finally {
      try { await restoreApi?.(); }
      finally { await releaseLease(); }
    }
  }
}
