// The screenshot manifest (demo-graph; design § Verification strategy, row V12):
// a capture replaces a stored file only when its pixels differ, and the manifest
// check names every file that is unlisted, missing or changed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { decodePng, samePixels, checkManifest, updateManifest, readManifest, selects, earlierVersions, MANIFEST_FILE } from '../manifest.mjs';
import { repositoryRoot } from '../source.mjs';

const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = data => { let c = 0xffffffff; for (const byte of data) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, body) => {
  const head = Buffer.alloc(8); head.writeUInt32BE(body.length, 0); head.write(type, 4, 'latin1');
  const tail = Buffer.alloc(4); tail.writeUInt32BE(crc(Buffer.concat([head.subarray(4), body])), 0);
  return Buffer.concat([head, body, tail]);
};
/** A PNG of `rows` (lists of [r, g, b] or [r, g, b, a]); `filter` and `level` change the bytes, not the pixels. */
function png(rows, { alpha = false, filter = 0, level = 9, text = null } = {}) {
  const channels = alpha ? 4 : 3, width = rows[0].length, stride = width * channels;
  const header = Buffer.alloc(13); header.writeUInt32BE(width, 0); header.writeUInt32BE(rows.length, 4); header[8] = 8; header[9] = alpha ? 6 : 2;
  const flat = rows.map(row => Buffer.from(row.flatMap(pixel => (alpha ? [pixel[0], pixel[1], pixel[2], pixel[3] ?? 255] : pixel.slice(0, 3)))));
  const lines = flat.map((line, y) => {
    const coded = Buffer.alloc(stride + 1); coded[0] = filter;
    for (let x = 0; x < stride; x += 1) {
      const left = x >= channels ? line[x - channels] : 0, up = y > 0 ? flat[y - 1][x] : 0, corner = x >= channels && y > 0 ? flat[y - 1][x - channels] : 0;
      const estimate = left + up - corner, a = Math.abs(estimate - left), b = Math.abs(estimate - up), c = Math.abs(estimate - corner);
      const predicted = [0, left, up, (left + up) >> 1, a <= b && a <= c ? left : b <= c ? up : corner][filter];
      coded[x + 1] = (line[x] - predicted) & 0xff;
    }
    return coded;
  });
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', header),
    ...(text ? [chunk('tEXt', Buffer.from(`Comment\0${text}`, 'latin1'))] : []),
    chunk('IDAT', zlib.deflateSync(Buffer.concat(lines), { level })), chunk('IEND', Buffer.alloc(0))]);
}
const sha256 = data => createHash('sha256').update(data).digest('hex');
const picture = [[[255, 0, 0], [0, 255, 0], [0, 0, 255]], [[10, 20, 30], [40, 50, 60], [250, 251, 252]]];
const other = [[[255, 0, 0], [0, 255, 0], [0, 0, 255]], [[10, 20, 30], [40, 50, 61], [250, 251, 252]]];
const versions = { productVersion: '1.2.3', logseqVersion: '2.0.2' };

async function withDirectory(use) {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'lecturer-demo-manifest-'));
  try { return await use(directory); } finally { await fs.rm(directory, { recursive: true, force: true }); }
}

test('a PNG decodes to its pixels with every line filter', () => {
  for (let filter = 0; filter <= 4; filter += 1) {
    const image = decodePng(png(picture, { filter }));
    assert.deepEqual([image.width, image.height, image.channels], [3, 2, 3]);
    assert.deepEqual([...image.pixels], picture.flat(2), `filter ${filter}`);
  }
  assert.equal(decodePng(Buffer.from('not a picture')), null);
});

test('files with the same pixels are the same picture, whatever their bytes', () => {
  const stored = png(picture, { filter: 0, level: 1 });
  const again = png(picture, { filter: 4, level: 9, text: 'captured later' });
  assert.notEqual(sha256(stored), sha256(again));
  assert.equal(samePixels(stored, again), true);
  // An opaque picture with an alpha channel shows the same pixels.
  assert.equal(samePixels(stored, png(picture, { alpha: true })), true);
  assert.equal(samePixels(stored, png(other)), false);
  assert.equal(samePixels(stored, png([picture[0]])), false);
  assert.equal(samePixels(stored, png(picture.map(row => row.map(pixel => [...pixel, 128])), { alpha: true })), false);
});

test('a capture is added, kept when its pixels are unchanged, and replaced when they differ', () => withDirectory(async directory => {
  const scene = { file: 'app-publish.png', scene: 'Publish tab', surface: 'app' };
  const first = png(picture, { level: 1 });
  assert.deepEqual(await updateManifest(directory, [{ ...scene, data: first }], versions), { added: ['app-publish.png'], replaced: [], unchanged: [], removed: [] });
  assert.deepEqual((await readManifest(directory)).screenshots, [{ ...scene, productVersion: '1.2.3', sha256: sha256(first) }]);
  assert.deepEqual(await checkManifest(directory), []);

  // The same pixels in other bytes, captured with a later version: nothing changes on disk.
  const later = await updateManifest(directory, [{ ...scene, data: png(picture, { level: 9, text: 'later' }) }], { ...versions, productVersion: '1.3.0' });
  assert.deepEqual(later, { added: [], replaced: [], unchanged: ['app-publish.png'], removed: [] });
  assert.equal(sha256(await fs.readFile(path.join(directory, scene.file))), sha256(first));
  assert.equal((await readManifest(directory)).screenshots[0].productVersion, '1.2.3');

  const changed = png(other);
  const replaced = await updateManifest(directory, [{ ...scene, data: changed }], { ...versions, productVersion: '1.3.0' });
  assert.deepEqual(replaced.replaced, ['app-publish.png']);
  assert.deepEqual((await readManifest(directory)).screenshots, [{ ...scene, productVersion: '1.3.0', sha256: sha256(changed) }]);
  assert.deepEqual(await checkManifest(directory), []);
}));

test('a plugin scene records the Logseq version; entries are sorted; other scenes stay unless pruned', () => withDirectory(async directory => {
  await updateManifest(directory, [{ file: 'plugin-setup.png', scene: 'Setup', surface: 'plugin', data: png(picture) }], versions);
  await updateManifest(directory, [{ file: 'app-publish.png', scene: 'Publish tab', surface: 'app', data: png(other) }], versions);
  const { screenshots } = await readManifest(directory);
  assert.deepEqual(screenshots.map(entry => [entry.file, entry.logseqVersion]), [['app-publish.png', undefined], ['plugin-setup.png', '2.0.2']]);
  assert.deepEqual(await checkManifest(directory), []);
  const pruned = await updateManifest(directory, [{ file: 'app-publish.png', scene: 'Publish tab', surface: 'app', data: png(other) }], versions, { prune: true });
  assert.deepEqual(pruned.removed, ['plugin-setup.png']);
  assert.deepEqual((await fs.readdir(directory)).sort(), ['app-publish.png', MANIFEST_FILE]);
  assert.deepEqual(await checkManifest(directory), []);
}));

test('the check names an unlisted file, a missing file, a changed file and an incomplete entry', () => withDirectory(async directory => {
  await updateManifest(directory, [
    { file: 'app-publish.png', scene: 'Publish tab', surface: 'app', data: png(picture) },
    { file: 'plugin-setup.png', scene: 'Setup', surface: 'plugin', data: png(picture, { text: 'plugin' }) },
    { file: 'preview-slide.png', scene: 'A Slide', surface: 'presentation', data: png(other) },
  ], versions);
  await fs.writeFile(path.join(directory, 'stray.png'), png(picture));
  await fs.rm(path.join(directory, 'preview-slide.png'));
  await fs.writeFile(path.join(directory, 'app-publish.png'), png(other));
  const manifest = await readManifest(directory);
  delete manifest.screenshots.find(entry => entry.file === 'plugin-setup.png').logseqVersion;
  manifest.screenshots.find(entry => entry.file === 'plugin-setup.png').scene = ' ';
  await fs.writeFile(path.join(directory, MANIFEST_FILE), JSON.stringify(manifest));
  const problems = await checkManifest(directory);
  assert.equal(problems.length, 5, problems.join('\n'));
  for (const pattern of [/stray\.png is not listed/, /preview-slide\.png is listed but the file is missing/, /app-publish\.png differs from its listed SHA-256/,
    /plugin-setup\.png is a plugin scene and names no Logseq version/, /plugin-setup\.png names no scene/])
    assert.ok(problems.some(problem => pattern.test(problem)), `${pattern} in\n${problems.join('\n')}`);
}));

test('screenshots of an earlier product or Logseq version are listed; the Logseq version counts for plugin scenes', () => {
  const manifest = { screenshots: [
    { file: 'app-publish.png', surface: 'app', productVersion: '0.10.0' },
    { file: 'app-problems.png', surface: 'app', productVersion: '0.11.0' },
    { file: 'plugin-outline.png', surface: 'plugin', productVersion: '0.11.0', logseqVersion: '2.0.1' },
    { file: 'plugin-toolbar.png', surface: 'plugin', productVersion: '0.10.0', logseqVersion: '2.0.1' },
  ] };
  assert.deepEqual(earlierVersions(manifest, { productVersion: '0.11.0', logseqVersion: '2.0.2' }), [
    'app-publish.png was captured for version 0.10.0.',
    'plugin-outline.png was captured for Logseq 2.0.1.',
    'plugin-toolbar.png was captured for version 0.10.0 and Logseq 2.0.1.',
  ]);
  assert.deepEqual(earlierVersions({ screenshots: [manifest.screenshots[1]] }, { productVersion: '0.11.0', logseqVersion: '2.0.2' }), []);
});

test('a scene filter selects the files that contain one of its texts; without a filter every file', () => {
  assert.equal(selects(null, 'app-publish.png'), true);
  assert.equal(selects('', 'app-publish.png'), true);
  assert.equal(selects('ribbon', 'plugin-ribbon-slide.png'), true);
  assert.equal(selects('ribbon', 'app-publish.png'), false);
  assert.equal(selects('ribbon-slide.png, app-', 'app-publish.png'), true);
  assert.equal(selects('ribbon-slide.png,app-', 'plugin-ribbon-slide-dark.png'), false);
});

test('the manifest of the Demo graph lists exactly the stored screenshots', async () => {
  const directory = path.join(repositoryRoot, 'demo/graph/assets/screenshots');
  assert.deepEqual(await checkManifest(directory), []);
  assert.ok((await readManifest(directory)).screenshots.length > 0, 'the Demo graph has screenshots');
});
