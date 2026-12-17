import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { LogseqGateway } from '../src/api.js';

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('Setup Maintenance offers only the Lecturer maintenance actions', () => {
  const start = html.indexOf('<details id="setup-maintenance"'), end = html.indexOf('</section>', start);
  assert.ok(start > 0 && end > start, 'Maintenance section found');
  const panels = [...html.slice(start, end).matchAll(/<details id="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(panels, ['setup-maintenance', 'rename-prefix', 'visibility-migration', 'uninstall-panel']);
});

test('Setup shows only the Lecturer legacy notice', () => {
  assert.deepEqual([...html.matchAll(/class="setup-notice"/g)].length, 1);
  assert.match(html, /<div id="legacy-notice" class="setup-notice"/);
});

test('the gateway has no reads or removals of another plugin namespace', () => {
  const methods = Object.getOwnPropertyNames(LogseqGateway.prototype);
  for (const name of ['namespaceDefinitions', 'readNamespaceUses', 'removeForeignNodeTag', 'removeForeignNodeValue', 'clearForeignDefault', 'removeForeignChoice', 'removeForeignProperty', 'removeForeignTag']) {
    assert.equal(methods.includes(name), false, name);
  }
});
