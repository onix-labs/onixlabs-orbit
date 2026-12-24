// Bundles the main process, the storage thread and the preload. A sandboxed preload can only
// require `electron`, so it must be one self-contained CommonJS file.
import { cp } from 'node:fs/promises';

import { build } from 'esbuild';

import { writeLicences } from './licences.mjs';

const shared = {
  bundle: true,
  metafile: true,
  platform: 'node',
  format: 'cjs',
  target: 'node22',
  sourcemap: process.argv.includes('--sourcemap') ? 'inline' : false,
  logLevel: 'warning',
  external: ['electron'],
  tsconfig: 'src/main/tsconfig.json',
};

const results = await Promise.all([
  build({
    ...shared,
    entryPoints: {
      main: 'src/main/main.ts',
      'sqlite-worker': 'src/main/storage/sqlite-worker.ts',
      'filter-engine-worker': 'src/main/browser/blocking/filter-engine-worker.ts',
    },
    outdir: 'dist/electron',
  }),
  build({
    ...shared,
    entryPoints: {
      'dock-page-preload': 'src/preload/dock-page-preload.ts',
      preload: 'src/preload/preload.ts',
      'popup-preload': 'src/preload/popup-preload.ts',
      'page-preload': 'src/preload/page-preload.ts',
      'passkey-guard-preload': 'src/preload/passkey-guard-preload.ts',
    },
    outdir: 'dist/electron',
    tsconfig: 'src/preload/tsconfig.json',
  }),
]);

// The filter lists Orbit ships, beside the code that reads them.
await cp('src/main/browser/blocking/lists', 'dist/electron/filter-lists', { recursive: true });

await writeLicences(results.map((result) => result.metafile));
