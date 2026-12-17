import {test,expect} from '@playwright/test';
import {withHost,root} from '../runtime.mjs';
import {captureTypstSources} from '../typst-source-proof.mjs';
import path from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
const exec=promisify(execFile);
test('M0-05: native sources and actual Typst 0.15 independent-cell/CSL proof',async()=>{
 test.setTimeout(300_000);let source;
 await withHost(async context=>{source=await captureTypstSources(context);},{name:'typst-native-sources',server:true});
 const r=await exec(path.join(root,'.cache/migration-proof-venv/bin/python'),[path.join(root,'scripts/verification/proof_typst.py'),source],{cwd:root,timeout:120_000,maxBuffer:100_000});
 console.log(r.stdout);expect(r.stderr).not.toContain('Traceback');
});

test('M0-04: actual native asset bytes, real derivatives and bounded acquisition consistency',async()=>{
 test.setTimeout(300_000);
 const {proveNativeAssets}=await import('../asset-proof.mjs');
 await withHost(async context=>{const result=await proveNativeAssets(context);expect(Object.values(result.checks).every(Boolean)).toBe(true);},{name:'native-asset-export',server:true});
});

test('M0-06: real native live flow, persistent preview and lifecycle epoch guards',async()=>{
 test.setTimeout(480_000);
 const {proveLivePreview}=await import('../live-proof.mjs');
 const result=await proveLivePreview();expect(Object.values(result.checks).every(Boolean)).toBe(true);
});
