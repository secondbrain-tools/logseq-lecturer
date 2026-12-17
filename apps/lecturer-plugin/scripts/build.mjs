/**
 * Build one classic browser script. No runtime module URLs, CDN, or vendored SDK.
 * Logseq's desktop JS-entry loader wraps it in HTML and loads its own official SDK.
 * TypeScript is only used as a JS module compiler, not as an application framework.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { verifyBuild } from './verify-build.mjs';
import { VERSION } from '../src/startup.js';
import definition from '../config/schema.js';
import styles from '../config/styles.js';
import { resolveSchema } from '../src/model.js';
import { validateStyles } from '../src/style-engine.js';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
let ts;
try { ts = require('typescript'); }
catch {
  // Permit an already installed global compiler for offline builds.
  try {
    const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
    const globalRoot = execFileSync(npm, ['root','-g'], { encoding:'utf8' }).trim();
    ts = require(path.join(globalRoot, 'typescript'));
  } catch { throw new Error('Build needs TypeScript 5.8.3: run npm install. The prebuilt release itself needs no npm installation.'); }
}
if (ts.version !== '5.8.3') throw new Error(`Use TypeScript 5.8.3 for a reproducible build; found ${ts.version}.`);
validateStyles(styles, await resolveSchema(definition));
const modules = new Map(), hashes = {};
async function visit(id) {
  if (modules.has(id)) return;
  const filename = path.join(root, id), source = await fs.readFile(filename, 'utf8');
  hashes[id] = createHash('sha256').update(source).digest('hex');
  const ast = ts.createSourceFile(id, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  const deps = {};
  for (const node of ast.statements) {
    if (!ts.isImportDeclaration(node) && !ts.isExportDeclaration(node)) continue;
    const spec = node.moduleSpecifier?.text;
    if (!spec) continue;
    if (!spec.startsWith('.')) throw new Error(`Runtime dependency ${spec} in ${id} is not bundled. Add explicit support first.`);
    const target = path.posix.normalize(path.posix.join(path.posix.dirname(id), spec));
    if (target.startsWith('../') || !target.endsWith('.js')) throw new Error(`Invalid source import ${spec} in ${id}`);
    deps[spec] = target;
  }
  const out = ts.transpileModule(source, {
    fileName:id, reportDiagnostics:true,
    compilerOptions:{ module:ts.ModuleKind.CommonJS, target:ts.ScriptTarget.ES2020, removeComments:false, sourceMap:false }
  });
  const errors = (out.diagnostics || []).filter(d => d.category === ts.DiagnosticCategory.Error);
  if (errors.length) throw new Error(ts.formatDiagnosticsWithColorAndContext(errors, {getCurrentDirectory:()=>root,getCanonicalFileName:f=>f,getNewLine:()=> '\n'}));
  modules.set(id, { code:out.outputText, deps });
  for (const dep of Object.values(deps)) await visit(dep);
}
await visit('src/main.js');
const template = await fs.readFile(path.join(root,'index.html'), 'utf8');
const markup = template.match(/<body>\s*([\s\S]*?)\s*<\/body>/i)?.[1];
if (!markup || /<script\b/i.test(markup)) throw new Error('index.html must be a script-free panel template.');
const css = await fs.readFile(path.join(root,'src/ui.css'), 'utf8');
const factories = [...modules].map(([id,m]) => `${JSON.stringify(id)}: [function(module, exports, require) {\n${m.code}\n}, ${JSON.stringify(m.deps)}]`).join(',\n');
const pkg = JSON.parse(await fs.readFile(path.join(root,'package.json'),'utf8'));
if (VERSION !== pkg.version) throw new Error('Startup version must match package.json before building.');
for (const file of ['package.json','icon.svg','index.html','src/ui.css','scripts/build.mjs','scripts/verify-build.mjs']) hashes[file] = createHash('sha256').update(await fs.readFile(path.join(root,file))).digest('hex');
const fingerprint = createHash('sha256').update(JSON.stringify(Object.entries(hashes).sort())).digest('hex').slice(0,16);
const buildIdentity = { version:pkg.version, entry:pkg.main, fingerprint };
const bundle = `/* Lecturer ${pkg.version}. Generated; edit src/ and config/, then npm run build. */
(function() { 'use strict';
  globalThis.__logseqLecturerBuild = ${JSON.stringify(buildIdentity)};
  document.title = 'Lecturer';
  document.body.innerHTML = ${JSON.stringify(markup)};
  const css = document.createElement('style'); css.textContent = ${JSON.stringify(css)}; document.head.appendChild(css);
  const modules = {\n${factories}\n};
  const cache = Object.create(null);
  function load(id) {
    if (cache[id]) return cache[id].exports;
    if (!modules[id]) throw new Error('Unknown bundled module: ' + id);
    const [factory, deps] = modules[id], module = cache[id] = { exports:{} };
    factory(module, module.exports, name => load(deps[name])); return module.exports;
  }
  try { load('src/main.js'); }
  catch (error) {
    const message = '[Lecturer] Entry failed: ' + (error.message || error);
    const view = document.getElementById('report');
    if (view) view.textContent += '\\n' + message;
    console.error(message, error);
    try { window.logseq?.showMainUI(); } catch (_) {}
  }
})();\n`;
await fs.mkdir(path.join(root,'dist'), {recursive:true});
await fs.writeFile(path.join(root,'dist/index.js'),bundle);
await fs.writeFile(path.join(root,'dist/BUILD.json'), JSON.stringify({
  version:pkg.version, entry:pkg.main, fingerprint, compiler:`TypeScript ${ts.version}`,
  sdk:'Official SDK injected by the Logseq desktop JS-entry loader; no bundled SDK replacement.',
  sha256:createHash('sha256').update(bundle).digest('hex'), sources:hashes
},null,2)+'\n');
await verifyBuild(root);
console.log(`Built ${pkg.main}: ${Buffer.byteLength(bundle)} bytes, ${modules.size} modules, no runtime ESM imports.`);
console.log('Load the folder containing package.json in Logseq Desktop. No npm commands are required for a prebuilt release.');
