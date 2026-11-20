import { defineConfig } from '@playwright/test';

// Drives the real, built app. Run `npm run build` first (`npm run test:e2e` does).
export default defineConfig({
  testDir: '.',
  testMatch: '**/*.e2e.ts',
  workers: 1,
  retries: process.env['CI'] === undefined ? 0 : 1,
  timeout: 30_000,
  reporter: process.env['CI'] === undefined ? 'list' : [['list'], ['html', { open: 'never' }]],
  use: { trace: 'retain-on-failure', screenshot: 'only-on-failure' },
});
