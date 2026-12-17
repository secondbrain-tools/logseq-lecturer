import { initializeGraph, call, writeEvidence } from './host.mjs';
import { seedIdentity, seedCapabilities } from './seed.mjs';
import { seedAssets } from './assets.mjs';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs/promises';
import { root, outputRoot, sha256 } from './runtime.mjs';
import {proofLogPath} from './proof-logs.mjs';

export async function httpCall(config, method, args = [], { authorized = true } = {}) {
  const response = await fetch(config.api.url, { method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(authorized ? { Authorization: `Bearer ${config.api.token}` } : {}) },
    body: JSON.stringify({ method, args }), signal: AbortSignal.timeout(8_000) });
  const text = await response.text();
  let body; try { body = JSON.parse(text); } catch { body = text; }
  return { status: response.status, body };
}

export async function startNativeHttp(context) {
  const serverStart = await context.page.evaluate(async () => {
    try { await window.apis.doAction(['server/do', 'start']); return { requested: true }; }
    catch (error) { return { requested: false, error: error?.message || String(error) }; }
  });
  const deadline = Date.now() + 15_000;
  while (Date.now() < deadline) {
    try { await httpCall(context.config, 'logseq.App.getAppInfo'); return { connected: true, serverStart }; }
    catch { await context.page.waitForTimeout(250); }
  }
  return { connected: false, serverStart };
}

export async function probeNative(context) {
  const ready = await initializeGraph(context);
  const identities = await seedIdentity(ready.frame, ready.graph);
  const capabilities = await seedCapabilities(ready.frame, identities);
  const assets = await seedAssets(ready.frame, ready.graph);
  const methods = [
    ['logseq.App.getAppInfo', []], ['logseq.App.checkCurrentIsDbGraph', []], ['logseq.App.getCurrentGraph', []],
    ['logseq.DB.datascriptQuery', ['[:find (pull ?e [*]) :in $ :where [?e :db/ident :logseq.class/Page]]']],
    ['logseq.DB.datascriptQuery', ['[:find (pull ?e [*]) :in $ :where [?e :db/ident :logseq.kv/local-graph-uuid]]'], 'nativeGraphIdentity'],
    ['logseq.Editor.getPage', [identities.pageUuid]], ['logseq.Editor.getBlock', [identities.blockUuid]],
    ['logseq.Editor.getPageBlocksTree', [identities.pageUuid]], ['logseq.Editor.getTag', [identities.publicationTagUuid]],
    ['logseq.Editor.getProperty', [capabilities.properties.outputs.spec.apiKey]],
    ['logseq.Editor.getBlock', [capabilities.referenceUuid], 'referenceBlock'],
    ['logseq.Editor.getAllTags', []], ['logseq.Editor.getAllProperties', []],
    ['logseq.Assets.makeUrl', [assets.assets['sample.png'].relative]],
  ];
  for (const choice of capabilities.properties.outputs.choices)
    methods.push(['logseq.Editor.getBlock', [choice.uuid], `choice.${choice.uuid}`]);
  const observations = {};
  // Test setup invokes the same native IPC action as the host's server panel.
  // All capability reads below still go over the actual HTTP boundary.
  const { connected, serverStart } = await startNativeHttp(context);
  observations.serverStart = serverStart;
  if (connected) {
    observations.unauthorized = await httpCall(context.config, methods[0][0], [], { authorized: false });
    observations.wrongToken = await httpCall({ ...context.config, api: { ...context.config.api, token: 'incorrect-e2e-token' } }, methods[0][0]);
    for (const [method, args, label] of methods) observations[label || method] = await httpCall(context.config, method, args);
    observations.unknownMethod = await httpCall(context.config, 'logseq.App.lecturerMissingProbeMethod');
  }
  const sdk = { graph: ready.graph,
    page: await call(ready.frame, 'Editor', 'getPage', identities.pageUuid),
    block: await call(ready.frame, 'Editor', 'getBlock', identities.blockUuid),
    tree: await call(ready.frame, 'Editor', 'getPageBlocksTree', identities.pageUuid) };
  const checks = {};
  try {
    assert.equal(connected, true, 'Native HTTP server never became reachable');
    assert.equal(observations.unauthorized.status, 401);
    assert.equal(observations.wrongToken.status, 401);
    for (const [method, , label] of methods) assert.equal(observations[label || method].status, 200, `Unavailable native HTTP capability: ${method}`);
    assert.equal(observations['logseq.App.checkCurrentIsDbGraph'].body, true);
    assert.deepEqual(observations['logseq.App.getCurrentGraph'].body, ready.graph);
    assert.equal(observations.nativeGraphIdentity.body[0][0][':kv/value'], ready.nativeGraphUuid);
    assert.equal(observations['logseq.Editor.getPage'].body.uuid, identities.pageUuid);
    assert.equal(observations['logseq.Editor.getBlock'].body.uuid, identities.blockUuid);
    assert.ok(observations['logseq.Editor.getPageBlocksTree'].body.every(n => typeof n.order === 'string'));
    assert.ok(observations.referenceBlock.body.refs.some(ref => ref.id === capabilities.targetId));
    assert.ok(observations.referenceBlock.body.refs.some(ref => ref.id === capabilities.blockId));
    assert.ok(capabilities.revisions.after > capabilities.revisions.before);
    const props = observations['logseq.Editor.getBlock'].body.properties;
    assert.equal(props[capabilities.properties.page_break.property.ident], false);
    assert.equal(props[capabilities.properties.reveal_step.property.ident][':logseq.property/value'], 0);
    for (const asset of Object.values(assets.assets)) assert.ok(asset.bytes > 0 && asset.sha256.length === 64);
    Object.assign(checks, { nativeHttp: true, authenticated: true, nativeDb: true, pageAndBlock: true,
      nativeChoices: true, nativeReferences: true, explicitFalseAndZero: true,
      ordering: true, entityRevisionChange: true, actualAssetBytes: true });
  } catch (error) { checks.failure = error.message; }
  for (const [name, asset] of Object.entries(assets.assets)) {
    const destination = proofLogPath(root,'M0-02/assets', name);
    await fs.mkdir(path.dirname(destination), { recursive: true });
    await fs.copyFile(path.join(outputRoot, 'fixtures', name), destination);
    assert.equal(sha256(await fs.readFile(destination)), asset.sha256);
  }
  const result = await writeEvidence('M0-02', context.config, { status: checks.failure ? 'BLOCKED' : 'DONE', host: ready.host,
    extensionBuild: ready.build, identities, capabilities, assets, sdk, http: { connected, observations },
    checks, fixtureHashes: { sdk: sha256(JSON.stringify(sdk)), http: sha256(JSON.stringify(observations)) },
    productionTransport: checks.failure ? null : {
      kind: 'authenticated native Logseq HTTP /api',
      discovery: 'DB.datascriptQuery using permanent native tag UUIDs',
      assets: 'Read-only local filesystem under the canonical host-reported graph path; snapshot hashing required',
      graphIdentity: 'Native :logseq.kv/local-graph-uuid; canonical path and native graph URL are provenance only',
      nativeGraphUuid: ready.nativeGraphUuid,
      sessionIdentity: 'Lecturer-owned session epoch, refreshed and graph-revalidated on connect/reconnect',
      sdkBridge: false,
    },
    limitations: ['HTTP is request/response; live change monitoring and stale-session rejection still require M0-06.',
      'Native empty-output presence and bibliographic source mapping remain contract/fixture gates.',
      'No native Asset entity or export/conversion feasibility is claimed by storage-byte fixtures.'] });
  console.log(JSON.stringify({ task: result.task, connected,
    methods: Object.fromEntries(Object.entries(observations).map(([key,value])=>[key,{ status: value.status, shape: Array.isArray(value.body) ? `array(${value.body.length})` : typeof value.body }])) }, null, 2));
  if (checks.failure) throw new Error(`M0-02 gate failed: ${checks.failure}`);
  return result;
}
