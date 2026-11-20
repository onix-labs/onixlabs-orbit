import { defineConfig } from '@playwright/test';

// Captures every screen for a visual review: `ORBIT_SHOTS=<folder> npx playwright test -c e2e/capture.config.ts`.
export default defineConfig({
  testDir: '.',
  testMatch: '**/*.capture.ts',
  workers: 1,
  timeout: 120_000,
  reporter: 'line',
});
