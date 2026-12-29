// Run from the repository root. Pass the path to three@0.160.0/build/three.module.js
// as the first argument. The study does not install dependencies into the suite.
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const here = path => new URL(path, import.meta.url);
const app = 'template-modules/apps/lecturer-demo/app/';
const fonts = 'template-modules/templates/suite-default/template/fonts/source-sans-3/';
const text = path => readFileSync(path, 'utf8');
const data = (file, type = 'text/javascript') => 'data:' + type + ';base64,' + readFileSync(file).toString('base64');
const three = process.argv[2] || 'node_modules/three/build/three.module.js';
if (createHash('sha256').update(readFileSync(three)).digest('hex') !==
    '76dea8151bc9352aef3528b4262e249b2604f62543828328db978d060d61a495') {
  throw new Error('Expected the reviewed Three.js r160 module.');
}
const imports = { three: data(three), experiment: data(app + 'experiment.js'),
  distribution: data(here('distribution.mjs')), comparison: data(here('comparison.mjs')),
  stacks: data(app + 'stacks.js'), tray: data(here('tray.mjs')) };
const css = text(app + 'demo.css') + text(here('comparison.css')) + text(here('preview.css'))
  .replaceAll(/SourceSans3-(Regular|Bold).ttf/g, file => data(fonts + file, 'font/ttf'));
const html = text(here('preview.html.in'))
  .replace('/* styles */', () => css)
  .replace('/* imports */', () => JSON.stringify({ imports }))
  .replace('/* controls */', () => text(here('controls.mjs')))
  .replace('<!-- notices -->', () => '<!--\n' + text(fonts + 'OFL.txt') + '\n' + text(here('three-license.txt')) + '\n-->');
mkdirSync('output/dice-preview', { recursive: true });
writeFileSync('output/dice-preview/index.html', html);
writeFileSync('output/dice-preview/distribution.html', `<!doctype html>
<html lang="en"><meta charset="utf-8"><title>Dice distribution</title>
<meta http-equiv="refresh" content="0; url=index.html#distribution">
<a href="index.html#distribution">Open the distribution</a></html>`);
