import { defineConfig } from '@playwright/test';
import { outputRoot } from './runtime.mjs';

export default defineConfig({
  testDir: './specs',
  testIgnore: '**/feasibility.spec.mjs',
  workers: 1,
  fullyParallel: false,
  retries: 0,
  timeout: 180_000,
  expect: { timeout: 15_000 },
  outputDir: `${outputRoot}/test-results`,
  reporter: [['list'], ['html', { outputFolder: `${outputRoot}/report`, open: 'never' }]],
});
