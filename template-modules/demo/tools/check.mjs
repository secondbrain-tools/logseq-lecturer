#!/usr/bin/env node
// The demo check: report the screenshots that were captured for an earlier
// version, then run the native checks of the build, the generation and the
// demonstration App (tests/build.spec.mjs). Arguments go to Playwright.
import { spawnSync } from 'node:child_process';
import { screenshotDirectory, versions } from './capture.mjs';
import { checkManifest, earlierVersions, readManifest } from './manifest.mjs';

const current = await versions();
const earlier = earlierVersions(await readManifest(screenshotDirectory), current);
if (earlier.length) {
  console.log(`Screenshots of an earlier version (current: ${current.productVersion}, Logseq ${current.logseqVersion}); "npm run demo:screenshots" takes them again:`);
  for (const line of earlier) console.log(`  ${line}`);
} else console.log(`Every screenshot was captured for version ${current.productVersion} and Logseq ${current.logseqVersion}.`);
const problems = await checkManifest(screenshotDirectory);
for (const problem of problems) console.error(`Screenshot manifest: ${problem}`);
if (process.argv.includes('--screenshots-only')) process.exit(problems.length ? 1 : 0);
const result = spawnSync('npx', ['playwright', 'test', ...process.argv.slice(2)], { stdio: 'inherit', cwd: import.meta.dirname });
process.exit(problems.length ? 1 : result.status ?? 1);
