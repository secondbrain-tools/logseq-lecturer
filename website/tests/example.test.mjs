import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, symlink, rename, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { refreshExample, selectLecture } from '../src/example.mjs';
import { exampleFiles, digest } from '../src/files.mjs';

test('refresh selects the reported pair, verifies staged bytes and preserves the previous pair', async t => {
  const root = await mkdtemp(path.join(tmpdir(), 'lecture-'));
  t.after(() => rm(root, {recursive:true, force:true}));
  const directory = path.join(root,'builds/short_2');
  const output = path.join(root,'example');
  const lecture = { title:'Logseq Lecturer in 18 slides', directory, status:'committed', generationId:null, targets:{} };
  const report = { schema:'logseq-lecturer/cli-v1', command:'generate', status:'ok', result:{publications:[lecture]} };
  const writeReport = () => writeFile(path.join(root,'report.json'), JSON.stringify(report));
  for (const [target, file, text] of [['presentation','index.html','<html data-lecturer-context="private"><main>Dice</main><script src="resources/runtime/native-session.js"></script></html>'],['document','lesson.pdf','%PDF-1.7']]) {
    const entrypoint = target + '/' + file;
    await mkdir(path.join(directory,target),{recursive:true});
    await writeFile(path.join(directory,entrypoint), text);
    lecture.targets[target] = {status:'fresh',snapshotId:'s',entrypoint,dependencies:[
      {path:entrypoint,sha256:digest(Buffer.from(text)),bytes:text.length}
    ]};
  }
  const io = exampleFiles(root,output);
  const update = () => refreshExample(io, ['index.html']);
  const inventory = () => readFile(path.join(output,'inventory.json'),'utf8');
  await writeReport();
  await update();
  assert.equal(await readFile(path.join(output,'presentation/index.html'),'utf8'),'<html><main>Dice</main></html>');
  const expected = await inventory();
  await rename(output,output+'.previous');
  await update();
  assert.equal(await inventory(),expected);
  assert.throws(()=>selectLecture({...report,result:{publications:[lecture,lecture]}}), /exactly one/);
  lecture.targets.document.snapshotId = 'different';
  await writeReport();
  await assert.rejects(update,/document.*snapshot/i);
  lecture.targets.document.snapshotId = 's';
  await writeReport();
  const file = path.join(directory,'document/lesson.pdf');
  await writeFile(file,'bad');
  await assert.rejects(update,/document.*digest/);
  await rm(file);
  await symlink(path.join(root,'report.json'),file);
  await assert.rejects(update,/symbolic link/);
  lecture.targets.document.entrypoint = '../other.pdf';
  await writeReport();
  await assert.rejects(update,/entrypoint/);
  assert.equal(await inventory(),expected);
  assert.equal(await readFile(path.join(output,'handout.pdf'),'utf8'),'%PDF-1.7');
});
