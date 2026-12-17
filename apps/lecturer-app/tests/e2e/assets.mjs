import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { outputRoot, sha256 } from './runtime.mjs';
import { call } from './host.mjs';

const exec = promisify(execFile);
export async function seedAssets(frame, graph) {
  const fixtureRoot = path.join(outputRoot, 'fixtures');
  await fs.mkdir(fixtureRoot, { recursive: true });
  const video = path.join(fixtureRoot, 'sample.mp4');
  await exec('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=blue:s=16x16:d=0.2',
    '-c:v', 'mpeg4', '-pix_fmt', 'yuv420p', video], { timeout: 15_000 });
  const inputs = {
    'sample.png': Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgaPj/HwAEggJ/59habAAAAABJRU5ErkJggg==', 'base64'),
    'sample.mp4': await fs.readFile(video),
    'sample.drawio': Buffer.from('<mxfile host="app.diagrams.net"><diagram name="Page-1"><mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/><mxCell id="2" value="Native fixture" vertex="1" parent="1"><mxGeometry x="0" y="0" width="100" height="40" as="geometry"/></mxCell></root></mxGraphModel></diagram></mxfile>'),
  };
  const assets = {};
  for (const [name, bytes] of Object.entries(inputs)) {
    // The host's real storage API accepts binary Buffer payloads. Do not write
    // files directly into its graph, fabricate responses, or patch its database.
    const storedPath = await frame.evaluate(async ({ name, bytes }) => {
      return await window.logseq.Assets.makeSandboxStorage().setItem(name, { type: 'Buffer', data: bytes });
    }, { name, bytes: [...bytes] });
    if (typeof storedPath !== 'string' || !path.resolve(storedPath).startsWith(path.join(graph.path, 'assets') + path.sep))
      throw new Error(`Host did not return an owned asset path for ${name}`);
    const read = await fs.readFile(storedPath);
    if (sha256(read) !== sha256(bytes)) throw new Error(`Actual asset bytes differ: ${name}`);
    const relative = '../' + path.relative(graph.path, storedPath).split(path.sep).join('/');
    const url = await call(frame, 'Assets', 'makeUrl', relative);
    assets[name] = { storedPath, relative, url, sha256: sha256(read), bytes: read.length };
    await fs.writeFile(path.join(fixtureRoot, name), bytes);
  }
  return { assets, setup: 'Official SDK Assets.makeSandboxStorage; no direct graph filesystem writes',
    acquisition: 'Read-only local filesystem, rooted in the real host-reported graph path',
    mediaTools: { ffmpeg: (await exec('ffmpeg', ['-version'])).stdout.split('\n')[0] },
    limitations: ['These are real host-owned byte fixtures; native Asset entity and content reference capture remains part of M0-03.'] };
}
