import {createHash} from 'node:crypto';
import {existsSync} from 'node:fs';
import {lstat, mkdir, mkdtemp, readdir, readFile, rename, rm, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {safePath} from './example.mjs';

export const digest = bytes => createHash('sha256').update(bytes).digest('hex');

export async function readInside(root,relative) {
  if (!safePath(relative)) throw Error('Unsafe path: ' + relative);
  let current = root;
  for (const segment of relative.split('/')) {
    current = path.join(current,segment);
    if ((await lstat(current)).isSymbolicLink()) throw Error('Unexpected symbolic link: ' + current);
  }
  return readFile(current);
}

export async function readGuide(root) {
  const files = new Map();
  for (const entry of await readdir(root,{recursive:true,withFileTypes:true})) {
    if (!entry.isFile()) continue;
    const name = path.relative(root,path.join(entry.parentPath,entry.name)).split(path.sep).join('/');
    if (name === '404.html' || name === '.nojekyll' || name.endsWith('.md')) continue;
    files.set(name,await readInside(root,name));
  }
  return files;
}

// Stage on the destination filesystem. Recover an interrupted first rename.
export async function replaceTree(destination,files) {
  const parent = path.dirname(destination);
  const backup = destination + '.previous';
  await mkdir(parent,{recursive:true});
  if (existsSync(backup)) {
    if (!existsSync(destination)) await rename(backup,destination);
    else await rm(backup,{recursive:true});
  }
  const stage = await mkdtemp(destination + '.stage-');
  try {
    for (const [name,bytes] of files) {
      if (!safePath(name)) throw Error('Unsafe destination: ' + name);
      const file = path.join(stage,name);
      await mkdir(path.dirname(file),{recursive:true});
      await writeFile(file,bytes,{flag:'wx'});
    }
    if (existsSync(destination)) await rename(destination,backup);
    try {
      await rename(stage,destination);
    } catch (error) {
      if (existsSync(backup)) await rename(backup,destination);
      throw error;
    }
  } finally {
    await rm(stage,{recursive:true,force:true});
  }
  await rm(backup,{recursive:true,force:true});
}

export function exampleFiles(root,output) {
  return {
    readReport: async () => JSON.parse(await readInside(root,'report.json')),
    async readVerifiedFile(directory,entry) {
      const folder = path.relative(root,directory).split(path.sep).join('/');
      if (!folder.startsWith('builds/')) throw Error('Unexpected build directory: ' + directory);
      const bytes = await readInside(root,folder + '/' + entry.path);
      if (bytes.length !== entry.bytes || digest(bytes) !== entry.sha256)
        throw Error(entry.path + ' digest mismatch. Generate the demo again.');
      return bytes;
    },
    async replaceExample(files) {
      const inventory = Object.fromEntries([...files.keys()].sort().map(key => [key,digest(files.get(key))]));
      files.set('inventory.json',JSON.stringify(inventory,null,2)+'\n');
      await replaceTree(output,files);
    }
  };
}
