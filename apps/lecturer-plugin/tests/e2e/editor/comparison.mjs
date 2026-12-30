import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { profileRoot, root, sha256 } from '../runtime.mjs';

export function power() {
  const read = (file) => (fs.existsSync(file) ? fs.readFileSync(file, 'utf8').trim() : 'unknown');
  return [
    read(process.env.EDITOR_AC_FILE || '/sys/class/power_supply/AC/online'),
    read('/sys/devices/system/cpu/cpu0/cpufreq/energy_performance_preference'),
  ];
}

export function restore() {
  // Seed and profiles belong to one temporary harness, never a developer's checkout.
  assert.equal(process.cwd(), root);
  assert.equal(fs.readFileSync('.editor-test-root', 'utf8').trim(), root);
  assert.ok(profileRoot.startsWith(path.resolve('.cache/logseq-e2e/profile-')));
  if (fs.existsSync(profileRoot)) {
    const saved = fs.mkdtempSync(path.dirname(profileRoot) + '/previous-');
    fs.renameSync(profileRoot, path.join(saved, 'profile'));
  }
  fs.cpSync('seed', profileRoot, { recursive: true });
}

export function previousBuild(config) {
  const manifest = JSON.parse(fs.readFileSync('baseline/BUILD.json'));
  const entry = fs.readFileSync('baseline/index.js');
  assert.equal(sha256(entry), manifest.sha256);
  assert.equal(manifest.version, JSON.parse(fs.readFileSync('package.json')).version);
  fs.writeFileSync(path.join(config.pluginDir, 'dist/index.js'), entry);
  config.inputFingerprint = manifest.fingerprint;
}
