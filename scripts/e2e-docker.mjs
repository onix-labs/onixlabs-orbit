#!/usr/bin/env node
// Runs the end-to-end suite in a Linux container with a virtual display, so a local run puts no
// window in front of the developer. Adapted from ONIXLabs Studio's scripts/e2e-docker.mjs.
//
// The suite drives the real application, main process and all, so it cannot run in a headless
// browser; and Electron has no headless mode on macOS or Windows. On Linux it draws to Xvfb instead.
//
// The repository is mounted into the container. Its `node_modules` is not: the container keeps its
// own, in a Docker volume, because Electron and esbuild are installed for the platform they run on.
// That install is redone only when `package-lock.json` changes.
//
//   npm run test:e2e                                   the whole suite
//   npm run test:e2e -- e2e/mail.e2e.ts -g invitation  any arguments go to Playwright
//   npm run capture:screens                            every screen, light and dark, to test-results/shots

import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { argv, exit } from 'node:process';
import { fileURLToPath } from 'node:url';

// Anchored to this file, so it runs the same from any working directory.
const repo = join(dirname(fileURLToPath(import.meta.url)), '..');
const image = 'onixlabs-orbit-e2e';
// One volume per checkout, so suites run from two worktrees at once never install over each other.
const modules = `onixlabs-orbit-e2e-node-modules-${createHash('sha256').update(repo).digest('hex').slice(0, 12)}`;
const nodeVersion = readFileSync(join(repo, '.nvmrc'), 'utf8').trim();

/**
 * Runs a command, showing its output, and stops this script when it fails.
 * @param {string} command The program.
 * @param {readonly string[]} args Its arguments.
 */
function run(command, args) {
  const result = spawnSync(command, args, { cwd: repo, stdio: 'inherit' });
  if (result.status !== 0) {
    exit(result.status ?? 1);
  }
}

/**
 * Quotes an argument for the container's shell.
 * @param {string} value The argument.
 * @returns {string} Returns it quoted.
 */
function quoted(value) {
  return `'${value.replaceAll("'", "'\\''")}'`;
}

try {
  execFileSync('docker', ['version', '--format', '{{.Server.Version}}'], { stdio: 'ignore' });
} catch {
  console.error('Docker is not running. Start Docker Desktop (or the Docker engine) and try again.');
  exit(1);
}

run('docker', [
  'build',
  '--quiet',
  '--build-arg',
  `NODE_VERSION=${nodeVersion}`,
  '--tag',
  image,
  join(repo, 'e2e', 'docker'),
]);

const args = argv.slice(2);
const hasConfig = args.some((arg) => arg === '-c' || arg === '--config' || arg.startsWith('--config='));
const playwright = [...(hasConfig ? [] : ['-c', 'e2e/playwright.config.ts']), ...args].map(quoted).join(' ');

// The install is skipped while the lockfile it was made from is unchanged; the postinstall hook
// downloads Linux's Electron into the container's own node_modules.
const steps = [
  'set -e',
  'stamp=node_modules/.e2e-docker-lock',
  'if ! cmp -s package-lock.json "$stamp"; then npm ci --no-audit --no-fund && cp package-lock.json "$stamp"; fi',
  'npx install-electron',
  // The packaged app has GrantFileProtocolExtraPrivileges off (electron-builder.yml); the suite runs
  // Electron from node_modules, so the same fuse is turned off there, and `file:` pages behave as
  // they will for the user.
  'npx electron-fuses write --app node_modules/electron/dist/electron GrantFileProtocolExtraPrivileges=off',
  'npm run build',
  `xvfb-run --auto-servernum --server-args='-screen 0 1600x1000x24' -- npx playwright test ${playwright}`,
].join('\n');

run('docker', [
  'run',
  '--rm',
  '--init',
  // Chromium uses shared memory for its renderers; Docker's 64 MB default crashes them.
  '--shm-size=2g',
  '--volume',
  `${repo}:/work`,
  '--volume',
  `${modules}:/work/node_modules`,
  // CI makes the suite pass `--no-sandbox` to Electron, which cannot set up its own sandbox in a
  // container, and retry a failed test once. The fake AI provider stands in for real ones.
  '--env',
  'CI=true',
  '--env',
  'ORBIT_FAKE_AI=1',
  '--env',
  `ORBIT_SHOTS=${process.env['ORBIT_SHOTS'] ?? 'test-results/shots'}`,
  image,
  'bash',
  '-c',
  steps,
]);
