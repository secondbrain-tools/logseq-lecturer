// Static check that an App artifact is self-contained: its files import only
// their own siblings and name no network address (interactive-app-components,
// "Supply the built-in demonstration App").
import fs from 'node:fs/promises';
import path from 'node:path';

// XML namespace names look like addresses but are never requested.
const NAMESPACE_NAMES = new Set(['http://www.w3.org/2000/svg', 'http://www.w3.org/1999/xhtml']);

const IMPORT_SPECIFIERS = [
  /\bimport\s+(?:[^'"()]*?\sfrom\s+)?['"]([^'"]+)['"]/g,
  /\bexport\s+[^'"]*?\sfrom\s+['"]([^'"]+)['"]/g,
  /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
  /@import\s+(?:url\(\s*)?['"]?([^'")\s;]+)/g,
];
const DYNAMIC_IMPORT = /\bimport\s*\(\s*(?!['"])/g;
const ADDRESS = /\b(?:https?|wss?):\/\/[^\s'"`)<>]+/g;
const NETWORK_CALLS = /\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|importScripts)\b/g;

async function files(directory) {
  const found = [];
  for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) found.push(...await files(full));
    else found.push(full);
  }
  return found.sort();
}

/**
 * Returns one finding per reference that leaves the artifact directory.
 * A finding is `{file, kind, reference}` with `file` relative to the directory.
 */
export async function findOutsideReferences(directory) {
  const root = path.resolve(directory);
  const findings = [];
  for (const file of await files(root)) {
    if (!/\.(?:m?js|css|html|json|ya?ml)$/.test(file)) continue;
    const text = await fs.readFile(file, 'utf8');
    const relative = path.relative(root, file);
    const report = (kind, reference) => findings.push({ file: relative, kind, reference });
    if (/\.(?:m?js|css)$/.test(file)) {
      for (const pattern of IMPORT_SPECIFIERS) {
        for (const [, specifier] of text.matchAll(pattern)) {
          const target = path.resolve(path.dirname(file), specifier);
          const local = specifier.startsWith('./') || specifier.startsWith('../');
          if (!local || !(target === root || target.startsWith(root + path.sep))) report('import', specifier);
        }
      }
      for (const match of text.matchAll(DYNAMIC_IMPORT)) report('computed import', match[0]);
      for (const match of text.matchAll(NETWORK_CALLS)) report('network call', match[0]);
    }
    for (const [address] of text.matchAll(ADDRESS)) {
      if (!NAMESPACE_NAMES.has(address)) report('address', address);
    }
  }
  return findings;
}
