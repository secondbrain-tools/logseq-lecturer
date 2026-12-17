// The isolated Logseq that holds the Demo graph. It is the pinned Logseq of the
// plugin's end-to-end harness with a profile of its own, so the Demo graph never
// shares a graph with a test run or with the graphs of the person who builds it.
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { repositoryRoot } from './source.mjs';

const harness = path.join(repositoryRoot, 'apps/lecturer-plugin/tests/e2e');
const harnessModule = file => import(pathToFileURL(path.join(harness, file)).href);

/** The harness profile of the Demo graph; tests choose another one. */
export const demoProfile = () => process.env.LECTURER_DEMO_PROFILE || 'lecturer-demo';

/**
 * Starts the isolated Logseq, opens or creates the graph and calls `use` with
 * `{frame, window, graph, graphUuid, api, call, query, directories}`. `frame`
 * is the plugin's panel, `window` the Logseq window, `api` the HTTP API endpoint
 * and token when `server` is set, and `directories()` asks the Logseq process
 * for its home and user-data directories. The host is closed when `use` returns or throws.
 */
export async function withDemoGraph(graphName, use, { server = false, name = 'demo-graph' } = {}) {
  // runtime.mjs reads the profile once, when it is first imported.
  const profile = demoProfile();
  if (process.env.LOGSEQ_E2E_PROFILE && process.env.LOGSEQ_E2E_PROFILE !== profile)
    throw new Error(`LOGSEQ_E2E_PROFILE is "${process.env.LOGSEQ_E2E_PROFILE}"; the Demo graph uses LECTURER_DEMO_PROFILE ("${profile}").`);
  process.env.LOGSEQ_E2E_PROFILE = profile;
  const { withHost } = await harnessModule('runtime.mjs');
  const { initializeGraph, call } = await harnessModule('host.mjs');
  return withHost(async context => {
    context.config.graphName = graphName;
    const ready = await initializeGraph(context);
    const invoke = (scope, method, ...args) => call(ready.frame, scope, method, ...args);
    return use({
      frame: ready.frame, window: context.page, graph: ready.graph, graphUuid: ready.nativeGraphUuid,
      api: context.config.api, call: invoke, query: text => invoke('DB', 'datascriptQuery', text),
      // Asked of the running Logseq process itself, not derived from the configuration.
      directories: () => context.app.evaluate(({ app }) => ({ home: app.getPath('home'), userData: app.getPath('userData') })),
    });
  }, { name, server });
}

/** Starts Logseq's HTTP API server, as its server panel does, and waits until it answers. */
export async function startHttpApi(host, { timeout = 20_000 } = {}) {
  const requested = await host.window.evaluate(async () => {
    try { await window.apis.doAction(['server/do', 'start']); return null; }
    catch (error) { return error?.message || String(error); }
  });
  const deadline = Date.now() + timeout;
  let last = requested;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(host.api.url, {
        method: 'POST', signal: AbortSignal.timeout(5_000),
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${host.api.token}` },
        body: JSON.stringify({ method: 'logseq.App.getCurrentGraph', args: [] }),
      });
      if (response.ok) return;
      last = `HTTP ${response.status}`;
    } catch (error) { last = error.message; }
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  throw new Error(`Logseq's HTTP API did not answer at ${host.api.url}: ${last}`);
}
