import { test, expect } from '@playwright/test';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import path from 'node:path';
import { withHost, outputRoot, cacheRoot, root } from '../runtime.mjs';
import { initializeGraph, call, writeEvidence } from '../host.mjs';
import { seedIdentity, uuidOf } from '../seed.mjs';
import { probeNative } from '../probe.mjs';
import { captureNativeFixtures } from '../fixtures.mjs';
import {proofLogPath} from '../proof-logs.mjs';

test('M0-ENV: native DB bootstrap, Lecturer SDK and identities survive an Electron restart', async () => {
  let first;
  await withHost(async context => {
    const ready = await initializeGraph(context);
    const identities = await seedIdentity(ready.frame, ready.graph);
    expect(await call(ready.frame, 'App', 'checkCurrentIsDbGraph')).toBe(true);
    expect(uuidOf(await call(ready.frame, 'Editor', 'getPage', identities.pageUuid))).toBe(identities.pageUuid);
    expect(uuidOf(await call(ready.frame, 'Editor', 'getBlock', identities.blockUuid))).toBe(identities.blockUuid);
    await context.page.screenshot({ path: path.join(outputRoot, 'native-before-restart.png') });
    first = { graph: ready.graph, nativeGraphUuid: ready.nativeGraphUuid, host: ready.host, extensionBuild: ready.build, identities };
  }, { name: 'native-before-restart' });
  await withHost(async context => {
    const ready = await initializeGraph(context);
    expect(ready.graph).toEqual(first.graph);
    expect(ready.nativeGraphUuid).toBe(first.nativeGraphUuid);
    expect(uuidOf(await call(ready.frame, 'Editor', 'getPage', first.identities.pageUuid))).toBe(first.identities.pageUuid);
    expect(uuidOf(await call(ready.frame, 'Editor', 'getBlock', first.identities.blockUuid))).toBe(first.identities.blockUuid);
    await context.page.screenshot({ path: path.join(outputRoot, 'native-after-restart.png') });
    await writeEvidence('M0-ENV', context.config, { status: 'DONE', ...first,
      commands: ['npm ci --ignore-scripts', 'npm run prepare:host', 'npm run init', 'npm test'],
      checks: { isolatedProfile: true, nativeDbGraphCreated: true, officialSdkConnected: true,
        publicationPageRead: true, publicationBlockRead: true, graphAndUuidsSurviveRestart: true },
      limitations: ['This verifies the test harness and native SDK reads, not the production Lecturer transport or export feasibility.'] });
  }, { name: 'native-after-restart' });
  for (const name of ['native-before-restart.png', 'native-after-restart.png'])
    await fs.copyFile(path.join(outputRoot, name), proofLogPath(root,'M0-ENV', name));
});

test('M0-02: authenticated native HTTP, properties, choices, references and actual asset bytes', async () => {
  await withHost(async context => {
    const result = await probeNative(context);
    expect(result.status).toBe('DONE');
    expect(result.productionTransport.sdkBridge).toBe(false);
  }, { name: 'native-http', server: true });
});

test('harness prevents concurrent hosts and saves diagnostics on a controlled failure', async () => {
  await assert.rejects(withHost(async context => {
    await initializeGraph(context);
    await assert.rejects(withHost(async () => { throw new Error('Second host must never launch'); }), /already leased/);
    throw new Error('Intentional harness diagnostic check');
  }, { name: 'controlled-failure' }), /Intentional harness diagnostic check/);
  const diagnostic = JSON.parse(await fs.readFile(path.join(outputRoot, 'controlled-failure.json'), 'utf8'));
  expect(diagnostic.error).toContain('Intentional harness diagnostic check');
  await fs.access(path.join(outputRoot, 'controlled-failure.png'));
  await fs.access(path.join(outputRoot, 'controlled-failure-trace.zip'));
  await assert.rejects(fs.access(path.join(cacheRoot, 'host.lock')), { code: 'ENOENT' });
});

test('M0-03: capture native structure, media, sources and all reference/negative cases', async () => {
  test.setTimeout(300_000);
  await withHost(async context => {
    const result = await captureNativeFixtures(context);
    expect(result.status).toBe('DONE');
    expect(Object.values(result.coverage).every(Boolean)).toBe(true);
  }, { name: 'native-fixtures', server: true });
});

test('M1-01: explicit no-output choice survives restart and differs from missing outputs', async () => {
  const {seedOutputPresence,readOutputPresence}=await import('../authoring-proof.mjs');
  let seed,before;
  await withHost(async context=>{
    seed=await seedOutputPresence(context);before=await readOutputPresence(context,seed);
  },{name:'authoring-presence-before',server:true});
  await withHost(async context=>{
    const after=await readOutputPresence(context,seed);
    expect(after.choiceUuid).toBe(before.choiceUuid);
    expect(after.propertyUuid).toBe(before.propertyUuid);
    expect(after.graph).toBe(before.graph);
    await writeEvidence('M1-01',context.config,{status:'DONE',...after,beforeRestart:before.captures,
      commands:['npm run schema:export && npm run build && npm test (extension)','npm test (isolated e2e)'],
      checks:{...after.checks,identityAndExplicitEmptySurviveRestart:true},
      limitations:['Draft contract only. Rendering support, M1-06 field/choice coverage and M1-07 freeze remain open. Native [] still means absence; explicit disabling uses the exclusive none choice.']});
  },{name:'authoring-presence-after',server:true});
});

test('M1-02: typed native source mapping, ordered contributors, dates and citation identities', async () => {
  test.setTimeout(300_000);
  const {proveNativeSources}=await import('../source-proof.mjs');
  await withHost(async context=>{
    const result=await proveNativeSources(context);
    expect(result.status).toBe('DONE');
    expect(Object.values(result.checks).every(Boolean)).toBe(true);
  },{name:'native-sources',server:true});
});

test('M1-06: retired inputs survive opening; explicit empty composition list remains distinct', async () => {
  const {proveAuthoringScope}=await import('../scope-proof.mjs');
  await withHost(async context=>{
    const result=await proveAuthoringScope(context);
    expect(Object.values(result.checks).every(Boolean)).toBe(true);
  },{name:'native-authoring-scope',server:true});
});
