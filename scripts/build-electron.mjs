// Bundles the main process, the storage thread and the preload. A sandboxed preload can only
// require `electron`, so it must be one self-contained CommonJS file.
import { build } from 'esbuild';

const shared = {
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'node22',
  sourcemap: process.argv.includes('--sourcemap') ? 'inline' : false,
  logLevel: 'warning',
  external: ['electron'],
  tsconfig: 'src/main/tsconfig.json',
};

await Promise.all([
  build({
    ...shared,
    entryPoints: { main: 'src/main/main.ts', 'sqlite-worker': 'src/main/storage/sqlite-worker.ts' },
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
