import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vitest/config';

// Unit tests for the main process, the preload and the shared contracts, run in plain Node. The
// renderer's tests run through `ng test`.
export default defineConfig({
  resolve: {
    alias: {
      '@shared': fileURLToPath(new URL('./src/shared', import.meta.url)),
    },
  },
  test: {
    environment: 'node',
    include: ['src/main/**/*.spec.ts', 'src/preload/**/*.spec.ts', 'src/shared/**/*.spec.ts'],
  },
});
