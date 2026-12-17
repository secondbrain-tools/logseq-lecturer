import path from 'node:path';
import {refreshExample} from './src/example.mjs';
import {exampleFiles} from './src/files.mjs';
import reviewed from './browser-files.json' with {type:'json'};

const root = import.meta.dirname;
await refreshExample(exampleFiles(path.resolve(root,'../output/demo'),path.join(root,'examples/dice')),reviewed);
console.log('Updated the dice presentation and handout. Review the inventory and notices before committing.');
