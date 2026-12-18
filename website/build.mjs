import path from 'node:path';
import reviewed from './browser-files.json' with {type:'json'};
import {buildWebsite} from './src/site.mjs';
import {digest,readGuide,readInside,replaceTree} from './src/files.mjs';
import {renderPage} from './src/render.mjs';

await buildWebsite({
  guide: process.argv.includes('--with-guide')
    ? await readGuide(path.resolve(import.meta.dirname,'../build/books/user-doc'))
    : undefined,
  read: name => readInside(import.meta.dirname,name),
  write: files => replaceTree(path.join(import.meta.dirname,'dist'),files),
  digest, renderPage, reviewed
});
console.log('Built website/dist');
