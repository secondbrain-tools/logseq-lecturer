import {prepare} from './runtime.mjs';
const config=await prepare();console.log('Prepared isolated Logseq '+config.release.tag+' with extension build '+config.inputFingerprint);
