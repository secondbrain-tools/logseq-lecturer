import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,cp,rm,readFile,readdir,unlink,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {digest} from '../src/files.mjs';

test('standalone build is reproducible and rejects a missing or corrupted module', async t => {
  const cwd = await mkdtemp(path.join(tmpdir(),'standalone-site-'));
  t.after(() => rm(cwd,{recursive:true,force:true}));
  for (const name of ['src','node_modules','content','templates','assets','examples','browser-files.json','build.mjs','package.json'])
    await cp(path.join(import.meta.dirname,'..',name),path.join(cwd,name),{recursive:true});
  const build = () => execFileSync(process.execPath,['build.mjs'],{cwd,stdio:'pipe'});
  const inventory = async () => {
    const dir = path.join(cwd,'dist');
    const result = {};
    for (const entry of await readdir(dir,{recursive:true,withFileTypes:true})) {
      if (!entry.isFile()) continue;
      const file = path.join(entry.parentPath,entry.name);
      const bytes = await readFile(file);
      assert.ok(bytes.length <= 25*1024*1024);
      assert.doesNotMatch(entry.name,/\.(json|typ|yaml|sh|md)$/);
      result[path.relative(dir,file)] = digest(bytes);
    }
    return result;
  };
  build();
  const first = await inventory();
  const home = await readFile(path.join(cwd,'dist/index.html'),'utf8');
  assert.ok(home.includes('href="https://github.com/secondbrain-tools/logseq-lecturer/blob/main/user-doc/README.md">User guide</a>'));
  const dice = await readFile(path.join(cwd,'dist/examples/dice/index.html'),'utf8');
  assert.match(dice,/user-doc\/app-components\.md/);
  const installation = await readFile(path.join(cwd,'dist/installation/index.html'),'utf8');
  for (const chapter of ['install','updates','ribbons']) {
    assert.ok(installation.includes('href="https://github.com/secondbrain-tools/logseq-lecturer/blob/main/user-doc/'+chapter+'.md"'));
  }
  assert.doesNotMatch(installation,/href="\/docs\//);
  assert.ok(first['installation/index.html'] && first['examples/dice/presentation/index.html']);
  build();
  assert.deepEqual(await inventory(),first);
  const module = path.join(cwd,'examples/dice/presentation/apps/lecturer-demo/app/tray.js');
  await writeFile(module,'bad');
  assert.throws(build,/tray.js/);
  await unlink(module);
  assert.throws(build,/tray.js/);
});

test('the website keeps upstream notices and the reviewed build dependencies', async () => {
  const site = path.resolve(import.meta.dirname,'..');
  for (const [source,copy] of [
    ['../template-modules/tone-icons/LICENSE','assets/tabler-license.txt'],
    ['../apps/lecturer-app/LICENSE','assets/app-license.txt'],
    ['examples/dice/presentation/template/reveal-theme/fonts/source-sans-pro/LICENSE','assets/source-sans-pro-license.txt']
  ]) assert.deepEqual(await readFile(path.join(site,copy)),await readFile(path.join(site,source)));
  const lock = JSON.parse(await readFile(path.join(site,'package-lock.json')));
  const dependencies = Object.entries(lock.packages).filter(([name])=>name).map(([name,pkg])=>{
    assert.ok(pkg.integrity.startsWith('sha512-'));
    return name.replace('node_modules/','')+'@'+pkg.version+' '+pkg.license;
  });
  assert.deepEqual(dependencies.sort(),[
    'argparse@2.0.1 Python-2.0','entities@4.5.0 BSD-2-Clause','linkify-it@5.0.4 MIT',
    'markdown-it@14.3.4 MIT','mdurl@2.1.0 MIT','punycode.js@2.3.1 MIT','uc.micro@2.1.0 MIT'
  ],'Review changes to the site build dependencies and their distribution before updating the approved list');
});
