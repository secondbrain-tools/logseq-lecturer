// The built-in demonstration App is self-contained (design V8). The fixtures
// prove that the check detects references that leave an artifact.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { findOutsideReferences } from '../app-boundary.mjs';
import { COMPONENT_IDS } from '../../../template-modules/apps/lecturer-demo/app/views.js';

const here = relative => fileURLToPath(new URL(relative, import.meta.url));

test('reports every reference that leaves an artifact', async () => {
  const findings = await findOutsideReferences(here('./fixtures/outward-app'));
  const seen = findings.map(({ file, kind, reference }) => `${file} ${kind} ${reference}`);
  for (const expected of [
    'app/include.js import preact',
    'app/include.js import ../../../../../template-modules/apps/lecturer-demo/app/experiment.js',
    'app/include.js import /absolute/helper.js',
    'app/include.js import https://cdn.example.org/chart.js',
    'app/include.js network call fetch',
    'app/include.js network call WebSocket',
    'app/include.js address wss://example.org/live',
    'app/style.css import https://fonts.example.org/css?family=Demo',
    'app/style.css address https://example.org/tile.png',
  ]) assert.ok(seen.includes(expected), `missing finding: ${expected}\nfound:\n${seen.join('\n')}`);
  assert.ok(findings.some(({ kind }) => kind === 'computed import'), 'a computed import is reported');
});

test('accepts sibling imports and namespace names', async () => {
  assert.deepEqual(await findOutsideReferences(here('./fixtures/contained-app')), []);
});

test('the App lecturer-demo imports only its own files and names no network address', async () => {
  const directory = here('../../../template-modules/apps/lecturer-demo');
  assert.deepEqual(await findOutsideReferences(directory), []);
});

test('the App lecturer-demo implements the three declared Components', () => {
  assert.deepEqual(COMPONENT_IDS, ['experiment-controls', 'experiment-histogram', 'experiment-summary']);
});
