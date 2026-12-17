// The manifest of the demo screenshots. Every PNG file under
// demo/graph/assets/screenshots is listed with the scene it shows, the surface it
// was taken from, the product versions at the time of capture and its SHA-256.
// A new capture replaces a stored file only when its pixels differ, so a capture
// run that changes nothing leaves the repository unchanged.
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';

export const MANIFEST_FILE = 'manifest.json';
export const SURFACES = ['plugin', 'app', 'presentation'];

const sha256 = data => createHash('sha256').update(data).digest('hex');
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/**
 * Decodes a PNG file into `{width, height, channels, pixels}`. Supported are
 * 8-bit greyscale, RGB and RGBA images without interlacing, which is what the
 * capture tools write; any other PNG returns null.
 */
export function decodePng(data) {
  if (data.length < 8 || !data.subarray(0, 8).equals(PNG_SIGNATURE)) return null;
  let offset = 8, header = null;
  const parts = [];
  while (offset + 8 <= data.length) {
    const length = data.readUInt32BE(offset), type = data.toString('latin1', offset + 4, offset + 8);
    const body = data.subarray(offset + 8, offset + 8 + length);
    if (type === 'IHDR') header = { width: body.readUInt32BE(0), height: body.readUInt32BE(4), depth: body[8], colour: body[9], interlace: body[12] };
    else if (type === 'IDAT') parts.push(body);
    else if (type === 'IEND') break;
    offset += 12 + length;
  }
  const channels = { 0: 1, 2: 3, 4: 2, 6: 4 }[header?.colour];
  if (!header || header.depth !== 8 || header.interlace !== 0 || !channels) return null;
  const { width, height } = header, stride = width * channels;
  const raw = zlib.inflateSync(Buffer.concat(parts));
  if (raw.length !== (stride + 1) * height) return null;
  const pixels = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (stride + 1)], line = y * (stride + 1) + 1, out = y * stride;
    for (let x = 0; x < stride; x += 1) {
      const left = x >= channels ? pixels[out + x - channels] : 0;
      const up = y > 0 ? pixels[out + x - stride] : 0;
      const corner = x >= channels && y > 0 ? pixels[out + x - stride - channels] : 0;
      let predicted = 0;
      if (filter === 1) predicted = left;
      else if (filter === 2) predicted = up;
      else if (filter === 3) predicted = (left + up) >> 1;
      else if (filter === 4) {
        const estimate = left + up - corner, a = Math.abs(estimate - left), b = Math.abs(estimate - up), c = Math.abs(estimate - corner);
        predicted = a <= b && a <= c ? left : b <= c ? up : corner;
      } else if (filter !== 0) return null;
      pixels[out + x] = (raw[line + x] + predicted) & 0xff;
    }
  }
  return { width, height, channels, pixels };
}

/** The colour of pixel `index` as [r, g, b, a], whatever the image stores. */
function colourAt(image, index) {
  const at = index * image.channels, p = image.pixels;
  if (image.channels === 1) return [p[at], p[at], p[at], 255];
  if (image.channels === 2) return [p[at], p[at], p[at], p[at + 1]];
  return [p[at], p[at + 1], p[at + 2], image.channels === 4 ? p[at + 3] : 255];
}

/** True when two PNG files show the same pixels. Files that cannot be decoded are compared by their bytes. */
export function samePixels(first, second) {
  if (first.equals(second)) return true;
  const a = decodePng(first), b = decodePng(second);
  if (!a || !b) return false;
  if (a.width !== b.width || a.height !== b.height) return false;
  for (let index = 0; index < a.width * a.height; index += 1) {
    const one = colourAt(a, index), other = colourAt(b, index);
    if (one[0] !== other[0] || one[1] !== other[1] || one[2] !== other[2] || one[3] !== other[3]) return false;
  }
  return true;
}

/** Reads the manifest of `directory`; a missing manifest is an empty one. */
export async function readManifest(directory) {
  try { return JSON.parse(await fs.readFile(path.join(directory, MANIFEST_FILE), 'utf8')); }
  catch (error) { if (error.code === 'ENOENT') return { screenshots: [] }; throw error; }
}

/**
 * Problems of the manifest of `directory`, as sentences. The manifest lists every
 * PNG file of the directory and nothing else; every entry names its scene, its
 * surface, the product version, the Logseq version for a plugin scene, and the
 * SHA-256 of the file as it is stored.
 */
export async function checkManifest(directory) {
  const problems = [];
  let manifest;
  try { manifest = await readManifest(directory); }
  catch (error) { return [`${MANIFEST_FILE} cannot be read: ${error.message}`]; }
  const entries = Array.isArray(manifest.screenshots) ? manifest.screenshots : [];
  if (!Array.isArray(manifest.screenshots)) problems.push(`${MANIFEST_FILE} has no list "screenshots".`);
  const files = (await fs.readdir(directory).catch(() => [])).filter(name => name.endsWith('.png')).sort();
  const listed = new Set();
  for (const entry of entries) {
    const name = entry?.file;
    if (typeof name !== 'string' || !/^[a-z0-9][a-z0-9-]*\.png$/.test(name)) { problems.push(`An entry has no valid file name: ${JSON.stringify(name)}.`); continue; }
    if (listed.has(name)) problems.push(`${name} is listed twice.`);
    listed.add(name);
    if (typeof entry.scene !== 'string' || !entry.scene.trim()) problems.push(`${name} names no scene.`);
    if (!SURFACES.includes(entry.surface)) problems.push(`${name} has the surface ${JSON.stringify(entry.surface)}; expected one of ${SURFACES.join(', ')}.`);
    if (typeof entry.productVersion !== 'string' || !entry.productVersion) problems.push(`${name} names no product version.`);
    if (entry.surface === 'plugin' && (typeof entry.logseqVersion !== 'string' || !entry.logseqVersion)) problems.push(`${name} is a plugin scene and names no Logseq version.`);
    const data = await fs.readFile(path.join(directory, name)).catch(() => null);
    if (!data) problems.push(`${name} is listed but the file is missing.`);
    else if (sha256(data) !== entry.sha256) problems.push(`${name} differs from its listed SHA-256; capture it again or correct the manifest.`);
  }
  for (const name of files) if (!listed.has(name)) problems.push(`${name} is not listed in ${MANIFEST_FILE}.`);
  if (JSON.stringify(entries.map(entry => entry?.file)) !== JSON.stringify(entries.map(entry => entry?.file).sort()))
    problems.push('The entries are not sorted by file name.');
  return problems;
}

/**
 * Takes new captures into `directory`. `captures` is a list of
 * `{file, scene, surface, data}`; `versions` is `{productVersion, logseqVersion}`.
 * A stored file is replaced only when the pixels of the capture differ, and its
 * entry keeps the versions of the capture that produced the stored pixels. Files
 * and entries of scenes that are not captured stay as they are unless `prune`
 * names the complete set of scenes. Returns `{added, replaced, unchanged, removed}`.
 */
export async function updateManifest(directory, captures, versions, { prune = false } = {}) {
  await fs.mkdir(directory, { recursive: true });
  const manifest = await readManifest(directory);
  const entries = new Map((manifest.screenshots ?? []).map(entry => [entry.file, entry]));
  const result = { added: [], replaced: [], unchanged: [], removed: [] };
  for (const capture of captures) {
    const target = path.join(directory, capture.file);
    const stored = await fs.readFile(target).catch(() => null);
    const previous = entries.get(capture.file);
    const versionsOf = () => ({ productVersion: versions.productVersion, ...(capture.surface === 'plugin' ? { logseqVersion: versions.logseqVersion } : {}) });
    if (stored && samePixels(stored, capture.data)) {
      result.unchanged.push(capture.file);
      entries.set(capture.file, { file: capture.file, scene: capture.scene, surface: capture.surface,
        ...(previous?.sha256 === sha256(stored) && previous.productVersion ? { productVersion: previous.productVersion, ...(previous.logseqVersion ? { logseqVersion: previous.logseqVersion } : {}) } : versionsOf()),
        sha256: sha256(stored) });
      continue;
    }
    await fs.writeFile(target, capture.data);
    (stored ? result.replaced : result.added).push(capture.file);
    entries.set(capture.file, { file: capture.file, scene: capture.scene, surface: capture.surface, ...versionsOf(), sha256: sha256(capture.data) });
  }
  if (prune) {
    const kept = new Set(captures.map(capture => capture.file));
    for (const name of [...entries.keys()]) if (!kept.has(name)) entries.delete(name);
    for (const name of await fs.readdir(directory)) if (name.endsWith('.png') && !kept.has(name)) { await fs.rm(path.join(directory, name)); result.removed.push(name); }
  }
  const screenshots = [...entries.values()].sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : 0));
  await fs.writeFile(path.join(directory, MANIFEST_FILE), `${JSON.stringify({ screenshots }, null, 2)}\n`);
  return result;
}

/**
 * The screenshots that were captured for another version than the current one,
 * as sentences. `versions` is `{productVersion, logseqVersion}`; the Logseq
 * version counts for plugin scenes only. Such a screenshot is not a problem: its
 * pixels were the same when it was last captured, or nobody has captured since.
 */
export function earlierVersions(manifest, versions) {
  const lines = [];
  for (const entry of manifest.screenshots ?? []) {
    const parts = [];
    if (entry.productVersion !== versions.productVersion) parts.push(`version ${entry.productVersion}`);
    if (entry.surface === 'plugin' && entry.logseqVersion !== versions.logseqVersion) parts.push(`Logseq ${entry.logseqVersion}`);
    if (parts.length) lines.push(`${entry.file} was captured for ${parts.join(' and ')}.`);
  }
  return lines;
}

/**
 * Whether a scene file is selected by `only`: a text, or several texts
 * separated by commas, of which the file name contains one. Without `only`
 * every scene is selected.
 */
export function selects(only, file) {
  const parts = String(only ?? '').split(',').map(part => part.trim()).filter(Boolean);
  return !parts.length || parts.some(part => file.includes(part));
}

