import path from 'node:path';
import fs from 'node:fs/promises';
import { profileRoot, root, sha256, writeJson } from './runtime.mjs';
import {proofLogPath} from './proof-logs.mjs';

export async function lecturerFrame(page) {
  // Match the host-generated entry for the exact plugin ID in our own profile.
  // The current official host supplies its own SDK before the unchanged bundle.
  let frame;
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    frame = page.frames().find(f => decodeURIComponent(f.url()).includes('/logseq-lecturer_index.html'));
    if (frame) break;
    await page.waitForTimeout(100);
  }
  if (!frame) throw new Error('Host-generated Lecturer iframe was not attached');
  await frame.waitForFunction(() => window.logseq?.connected && window.__logseqLecturer?.events.some(e => e.includes('Authoring UI ready')), undefined, { timeout: 30_000 });
  return frame;
}

export async function call(frame, scope, method, ...args) {
  return frame.evaluate(async ({ scope, method, args }) => {
    const sdk = window.logseq;
    if (!sdk?.connected) throw new Error('Official SDK is disconnected');
    let timer;
    try {
      return await Promise.race([sdk[scope][method](...args), new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error(`Host API timed out: ${scope}.${method}`)), 8_000);
      })]);
    } catch (error) {
      const message = error instanceof Error ? error.message : JSON.stringify(error);
      throw new Error(`${scope}.${method}: ${message}`);
    } finally { clearTimeout(timer); }
  }, { scope, method, args });
}

export async function readyHost({ page, app, config }) {
  await page.waitForSelector('#root', { state: 'visible', timeout: 30_000 });
  const frame = await lecturerFrame(page);
  let graph;
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    graph = await call(frame, 'App', 'getCurrentGraph');
    if (graph) break;
    await page.waitForTimeout(250);
  }
  if (!graph) throw new Error('Logseq did not initialize a DB graph');
  if (!await call(frame, 'App', 'checkCurrentIsDbGraph')) throw new Error('Logseq opened a non-DB graph');
  // A selected graph and a connected SDK precede DB-worker readiness on this
  // host. Prove a real entity read before allowing any fixture writes.
  let databaseReady = false, lastReadError;
  const readDeadline = Date.now() + 30_000;
  while (Date.now() < readDeadline) {
    try {
      const rows = await call(frame, 'DB', 'datascriptQuery', '[:find (pull ?e [*]) :in $ :where [?e :db/ident :logseq.class/Page]]');
      if (Array.isArray(rows) && rows.length === 1 && rows[0][0]) { databaseReady = true; break; }
    } catch (error) { lastReadError = error.message; }
    await page.waitForTimeout(250);
  }
  if (!databaseReady) throw new Error(`Native database never became readable: ${lastReadError || 'Page tag missing'}`);
  const graphIdentityRows = await call(frame, 'DB', 'datascriptQuery',
    '[:find (pull ?e [*]) :in $ :where [?e :db/ident :logseq.kv/local-graph-uuid]]');
  const nativeGraphUuid = graphIdentityRows?.[0]?.[0]?.[':kv/value'];
  if (graphIdentityRows.length !== 1 || !/^[a-f0-9-]{36}$/i.test(nativeGraphUuid || ''))
    throw new Error('The native durable local graph UUID is unavailable');
  const host = await app.evaluate(({ app }) => ({ version: app.getVersion(), electron: process.versions.electron, chrome: process.versions.chrome, userData: app.getPath('userData'), home: app.getPath('home') }));
  if (host.version !== config.release.tag) throw new Error(`Unexpected host version: ${host.version}`);
  if (path.resolve(host.userData) !== config.userDataDir || path.resolve(host.home) !== config.homeDir)
    throw new Error('Electron profile isolation failed');
  if (!graph.path || !path.resolve(graph.path).startsWith(path.join(config.homeDir, 'logseq/graphs') + path.sep))
    throw new Error('Logseq graph is outside the isolated test profile');
  const build = await frame.evaluate(() => window.__logseqLecturerBuild);
  return { frame, graph, host, build, nativeGraphUuid };
}

export async function initializeGraph(context) {
  const { page, config } = context;
  let ready = await readyHost(context);
  if (path.basename(ready.graph.path) !== config.graphName) {
    const expected = path.join(config.homeDir, 'logseq/graphs', config.graphName, 'db.sqlite');
    try {
      await fs.access(expected);
      throw new Error(`Managed graph exists but is not selected: ${expected}. Refusing to create a duplicate.`);
    } catch (error) { if (error.code !== 'ENOENT') throw error; }
    // A fresh profile opens a small hidden window; the graph menu must be in the viewport.
    await context.app.evaluate(({ BrowserWindow }) => { for (const w of BrowserWindow.getAllWindows()) { w.setSize(1400, 900); w.show(); } });
    await call(ready.frame, 'App', 'setLeftSidebarVisible', true);
    await page.getByText(path.basename(ready.graph.path), { exact: true }).first().click();
    await page.getByText('Create db graph', { exact: true }).click();
    await page.getByPlaceholder('your graph name', { exact: true }).fill(config.graphName);
    await page.getByRole('button', { name: 'Submit', exact: true }).click();
    const deadline = Date.now() + 30_000;
    while (Date.now() < deadline) {
      const graph = await call(ready.frame, 'App', 'getCurrentGraph');
      if (graph?.path && path.basename(graph.path) === config.graphName) break;
      await page.waitForTimeout(250);
    }
    ready = await readyHost(context);
  }
  if (path.basename(ready.graph.path) !== config.graphName) throw new Error('Native DB graph creation did not complete');
  await fs.access(path.join(ready.graph.path, 'db.sqlite'));
  return ready;
}

export async function writeEvidence(task, config, data) {
  const files = ['package.json', 'package-lock.json', 'runtime.mjs', 'host.mjs', 'cli.mjs', 'logseq-release.json', 'input-baseline.json',
    'seed.mjs', 'assets.mjs', 'probe.mjs', 'native-schema.mjs', 'fixture-graph.mjs', 'native-media.mjs',
    'fixtures.mjs', 'native-negative.mjs', 'authoring-proof.mjs', 'source-proof.mjs', 'scope-proof.mjs', 'playwright.config.mjs', 'specs/native.spec.mjs'];
  const harnessHashes = {};
  for (const file of files) harnessHashes[file] = sha256(await fs.readFile(new URL(file, import.meta.url)));
  const result = { task, capturedAt: new Date().toISOString(), inputFingerprint: config.inputFingerprint,
    hostAsset: config.release, harnessHashes, profileRoot, ...data };
  await writeJson(proofLogPath(root,`${task}/result.json`), result);
  return result;
}
