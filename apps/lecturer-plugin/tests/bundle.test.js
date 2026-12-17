import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { verifyBuild } from '../scripts/verify-build.mjs';
import { VERSION } from '../src/startup.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
test('distributed entry, package version and source hashes are in sync',async()=>{
  const build=await verifyBuild(root);assert.equal(build.version,VERSION);assert.equal(build.entry,'dist/index.js');
  assert.ok(build.sources['src/api.js']);assert.ok(build.sources['index.html']);assert.ok(build.sources['src/ui.css']);
  const js=await fs.readFile(path.join(root,build.entry),'utf8');assert.ok(js.includes(':in $ :where [(identity ${idLiteral(id)}) ?e]'));
  assert.ok(js.includes(build.fingerprint));
});
test('a source-only API patch fails release consistency validation',async()=>{
  const temp=await fs.mkdtemp(path.join(os.tmpdir(),'lecturer-stale-build-'));
  try {
    const build=JSON.parse(await fs.readFile(path.join(root,'dist/BUILD.json'),'utf8'));
    for(const file of [...Object.keys(build.sources), 'dist/BUILD.json','dist/index.js']) {
      const target=path.join(temp,file);await fs.mkdir(path.dirname(target),{recursive:true});await fs.copyFile(path.join(root,file),target);
    }
    await fs.appendFile(path.join(temp,'src/api.js'),'\n// source-only patch without rebuild\n');
    await assert.rejects(verifyBuild(temp),/Source changed without rebuilding: src\/api.js/);
  } finally {await fs.rm(temp,{recursive:true,force:true});}
});
