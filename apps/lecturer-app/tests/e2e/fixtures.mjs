import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { initializeGraph, writeEvidence } from './host.mjs';
import { httpCall, startNativeHttp } from './probe.mjs';
import { seedFixtureGraph } from './fixture-graph.mjs';
import { seedNativeAssets, seedNativeEmbeds } from './native-media.mjs';
import { fixtureUuid } from './native-schema.mjs';
import { observeNegativeEmbeds } from './native-negative.mjs';
import { root, outputRoot, sha256, writeJson } from './runtime.mjs';

export async function captureNativeFixtures(context) {
  const ready = await initializeGraph(context);
  const graph = await seedFixtureGraph(ready.frame);
  console.log('M0-03: native structure, schema and source examples authored');
  const assets = await seedNativeAssets(context, ready, graph);
  const embeds = await seedNativeEmbeds(context, ready, graph);
  const nativeNegativeEmbeds = await observeNegativeEmbeds(ready.frame);
  console.log('M0-03: real assets, repeated embeds and negative native links authored');
  for (const item of nativeNegativeEmbeds.cases) {
    assert.equal(item.error, null, `${item.kind}: valid native negative-link import failed`);
    const nodes = item.raw.map(row => row[0]);
    assert.equal(nodes.length, item.kind === 'self' ? 1 : 2);
    if (item.kind === 'self') assert.equal(nodes[0].link.id, nodes[0].id);
    else { assert.equal(nodes[0].link.id, nodes[1].id); assert.equal(nodes[1].link.id, nodes[0].id); }
  }
  const server = await startNativeHttp(context);
  assert.equal(server.connected, true, 'Native HTTP must be available for fixture capture');
  const captures = {};
  async function read(method, args) {
    const response = await httpCall(context.config, method, args);
    assert.equal(response.status, 200, `${method} capture failed: ${JSON.stringify(response.body)}`);
    assert.ok(!response.body?.error, `${method} returned an error object`);
    return response.body;
  }
  async function capture(role, uuid, isPage = false) {
    assert.match(uuid, /^[a-f0-9-]{36}$/i);
    const raw = await read('logseq.DB.datascriptQuery', [`[:find (pull ?e [*]) :in $ :where [?e :block/uuid #uuid "${uuid}"]]`]);
    assert.equal(raw.length, 1, `Native fixture role missing: ${role}`);
    const method = isPage ? 'logseq.Editor.getPage' : 'logseq.Editor.getBlock';
    captures[role] = { uuid, provenance: 'observed from real Logseq 2.0.2 native HTTP',
      request: { method, args: [uuid] }, dto: await read(method, [uuid]), raw: raw[0][0] };
    if (isPage) captures[role].tree = await read('logseq.Editor.getPageBlocksTree', [uuid]);
  }
  const nativeGraphIdentity = await read('logseq.DB.datascriptQuery',
    ['[:find (pull ?e [*]) :in $ :where [?e :db/ident :logseq.kv/local-graph-uuid]]']);
  assert.equal(nativeGraphIdentity[0][0][':kv/value'], ready.nativeGraphUuid);
  for (const [role, uuid] of Object.entries(graph.roles)) await capture(role, uuid, graph.pageRoles.includes(role));
  for (const [key, entity] of Object.entries(graph.tags)) await capture(`type.${key}`, entity.uuid);
  for (const [key, field] of Object.entries({ ...graph.fields, ...Object.fromEntries(Object.entries(graph.sourceFields).map(([k,v])=>[`source.${k}`,v])) }))
    await capture(`property.${key}`, field.property.uuid);
  await capture('renamedChoice', graph.renamedChoice.uuid);
  for (const name of ['Asset', 'Page', 'Root', 'Tag', 'Property']) {
    const rows = await read('logseq.DB.datascriptQuery', [`[:find (pull ?e [*]) :in $ :where [?e :db/ident :logseq.class/${name}]]`]);
    assert.equal(rows.length, 1);
    await capture(`builtin.${name}`, rows[0][0].uuid);
  }
  for (const [role, node] of Object.entries(captures)) if (role.startsWith('property.')) {
    assert.equal(Object.hasOwn(node.raw, ':public?') || Object.hasOwn(node.raw, 'public?'), false,
      'Obsolete public metadata must not invalidate native plugin property definitions');
  }
  const missingTarget = await read('logseq.Editor.getBlock', [graph.missingUuid]);
  assert.equal(missingTarget, null, 'The missing-target case must not silently create a node');
  const get = role => captures[role].raw;
  assert.notEqual(graph.roles.blockPublication, graph.roles.duplicatePublication);
  assert.equal(get('blockPublication').title, get('duplicatePublication').title);
  assert.equal(get('renamedChoice').title, graph.renamedChoice.observedLabel);
  assert.equal(get('renamedChoice').uuid, graph.renamedChoice.uuid);
  assert.equal(get('zeroFalse')[graph.fields.page_break.property.ident], false);
  const zero = captures.zeroFalse.dto.properties[graph.fields.reveal_step.property.ident];
  assert.equal(zero[':logseq.property/value'], 0);
  assert.equal(get('embed.first').link.id, get('embed.target').id);
  assert.equal(get('embed.repeated').link.id, get('embed.target').id);
  assert.ok(get('outsideRef').refs.some(ref => ref.id === get('outsidePage').id));
  assert.ok(get('outsideRef').refs.some(ref => ref.id === get('outsideBlock').id));
  const outputIdent = graph.fields.outputs.property.ident;
  const emptyPresence = Object.hasOwn(get('emptyOutputs'), outputIdent);
  const missingPresence = Object.hasOwn(get('missingOutputs'), outputIdent);
  assert.equal(emptyPresence, false); assert.equal(missingPresence, false);
  const serialized = {
    fixtureVersion: 1, hostVersion: ready.host.version, inputFingerprint: context.config.inputFingerprint,
    authoring: { kind: 'synthetic example graph authored through real native APIs/UI',
      personalData: false, sourceMapping: graph.sourceMapping },
    roles: graph.roles, captures, nativeGraphIdentity,
    missingTarget: { uuid: graph.missingUuid, response: missingTarget, creationError: graph.missingReferenceError },
    emptyOutputs: { writtenValue: [], emptyPresence, missingPresence, limitation: 'Empty native multi-value is absent; durable explicit disable remains an M1 contract gate.' },
    assets: Object.fromEntries(Object.entries(assets).map(([key, asset]) => [key, { ...asset, observedPath: '<isolated-graph>/assets/' + asset.nativeFilename }])),
    nativeEmbeds: embeds, nativeNegativeEmbeds,
  };
  // Negative vectors are explicitly synthetic. Their link shape is grounded in
  // the actual native embeds above; no claim that Logseq authored cycles.
  const selfUuid = await fixtureUuid('synthetic.self');
  const aUuid = await fixtureUuid('synthetic.cycle.a'), bUuid = await fixtureUuid('synthetic.cycle.b');
  const negative = { provenance: 'synthetic preflight vectors derived from observed native block/link; not live host captures',
    expectedPolicy: 'Native embeds are unsupported initially, including self, repeated and cyclic forms; preflight must terminate without expansion.',
    cases: {
      selfEmbed: [{ id: 900001, uuid: selfUuid, title: '', link: { id: 900001 } }],
      cyclicEmbeds: [{ id: 900002, uuid: aUuid, title: '', link: { id: 900003 } }, { id: 900003, uuid: bUuid, title: '', link: { id: 900002 } }],
    } };
  const files = { 'native.json': JSON.stringify(serialized, null, 2) + '\n', 'synthetic-negative.json': JSON.stringify(negative, null, 2) + '\n' };
  const hashes = Object.fromEntries(Object.entries(files).map(([name,bytes])=>[name,sha256(bytes)]));
  for (const asset of Object.values(assets)) hashes[asset.sourceFile] = asset.sha256;
  const captureHash = sha256(JSON.stringify(hashes));
  const relative = `tests/fixtures/logseq2/2.0.2/${captureHash}`;
  const destination = path.join(root, relative);
  await fs.mkdir(destination, { recursive: true });
  for (const [name, bytes] of Object.entries(files)) await fs.writeFile(path.join(destination, name), bytes);
  for (const asset of Object.values(assets)) await fs.copyFile(path.join(outputRoot, 'fixtures', asset.sourceFile), path.join(destination, asset.sourceFile));
  const coverage = { nativePublicationPageAndBlock: true, profile: true, structure: true, group: true,
    table: true, nativeAssetsAndBytes: true, provisionalSourceRecords: true, ordinaryPageAndBlockReferences: true,
    falseZeroMissingAndEmpty: true, renamedChoiceIdentity: true, duplicateTitles: true, hiddenTarget: true,
    nativeRepeatedEmbeds: true, nativeSelfAndCycleLinks: true, observedSelfAndCycleImportAttempts: true,
    nativeDurableGraphUuid: true, validPluginPropertyDefinitions: true, syntheticSelfAndCycleNegativeVectors: true, missingTarget: true };
  await writeJson(path.join(root, 'tests/fixtures/logseq2/manifest.json'), { fixtureVersion: 1, capture: relative,
    captureHash, hashes, host: ready.host, inputFingerprint: context.config.inputFingerprint, coverage });
  const result = await writeEvidence('M0-03', context.config, { status: 'DONE', host: ready.host,
    extensionBuild: ready.build, nativeGraphUuid: ready.nativeGraphUuid, fixtureLocation: relative, captureHash, fixtureHashes: hashes, coverage,
    isolatedExampleGraph: { name: ready.graph.name, authoredRoot: graph.roles.publication, nativeTypes: Object.keys(graph.tags) },
    sourceMapping: graph.sourceMapping,
    limitations: ['Source fields are provisional fixture-only native metadata, not a frozen production bibliography schema.',
      'Native self/cyclic import attempts and their exact responses are observed; separate synthetic vectors remain explicitly labeled.',
      'Empty outputs cannot yet be distinguished from absent values; M1 must define a durable explicit representation.',
      'No export, embed expansion, source formatting, or renderer capability is claimed.'] });
  console.log(JSON.stringify({ task: 'M0-03', status: result.status, fixtures: relative, capturedNodes: Object.keys(captures).length, coverage }, null, 2));
  return result;
}
