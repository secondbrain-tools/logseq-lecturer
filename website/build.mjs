import path from 'node:path';
import reviewed from './browser-files.json' with {type:'json'};
import {buildWebsite} from './src/site.mjs';
import {digest,readInside,replaceTree} from './src/files.mjs';
import {renderPage} from './src/render.mjs';

await buildWebsite({
  read: name => readInside(import.meta.dirname,name),
  write: files => replaceTree(path.join(import.meta.dirname,'dist'),files),
  digest, renderPage, reviewed
});
console.log('Built website/dist');
