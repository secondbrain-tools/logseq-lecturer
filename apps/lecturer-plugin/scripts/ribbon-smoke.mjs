/** Required compiled UI gate. A missing browser or a failed child is an error, never a skip. */
import {execFileSync} from 'node:child_process';
import path from 'node:path';
const root=path.resolve(import.meta.dirname,'..');
for(const test of ['ribbon-details-ui-smoke','ribbon-layout-ui-smoke','ribbon-ui-smoke','inline-save-ui-smoke','ribbon-controls-ui-smoke','outline-performance-ui-smoke','slide-context-ui-smoke','setup-ui-smoke']){
 console.log('Checking '+test);
 execFileSync(process.execPath,['tests/'+test+'.mjs'],{cwd:root,stdio:'inherit',env:process.env});
}
