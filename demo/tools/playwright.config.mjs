// Native checks of the Demo graph: they start the isolated Logseq of the plugin's
// end-to-end harness, so they need a display and are not part of `npm test`.
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  testMatch: '*.spec.mjs',
  workers: 1,
  fullyParallel: false,
  retries: 0,
  // A first run installs the Lecturer schema into a new graph, which takes several minutes.
  timeout: 45 * 60_000,
  outputDir: '../../output/demo-check/test-results',
  reporter: [['list']],
});
