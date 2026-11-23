// Builds orbit-location, the small Swift helper that asks the Mac's own location service
// (CoreLocation) where the Mac is, for pages the user lets see it. Mac only and optional: on other
// systems, or without the Swift compiler (Xcode's command line tools), it is skipped and Orbit tells
// pages their location isn't available.
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const source = join(root, 'src', 'native', 'location', 'main.swift');
const out = join(root, 'build', 'native');
const helper = join(out, 'orbit-location');

function hasSwift() {
  try {
    execFileSync('xcrun', ['--find', 'swiftc'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

if (process.platform !== 'darwin') {
  console.log('orbit-location: not a Mac, skipped.');
  process.exit(0);
}
if (!hasSwift()) {
  console.log('orbit-location: no Swift compiler (install Xcode’s command line tools), skipped.');
  process.exit(0);
}

mkdirSync(out, { recursive: true });
// One helper for Apple-chip and Intel Macs, as the app is.
const slices = ['arm64', 'x86_64'].map((arch) => {
  const slice = join(out, `orbit-location-${arch}`);
  execFileSync(
    'xcrun',
    ['swiftc', '-O', '-target', `${arch}-apple-macos12`, '-framework', 'CoreLocation', '-o', slice, source],
    { stdio: 'inherit' },
  );
  return slice;
});
execFileSync('lipo', ['-create', ...slices, '-output', helper], { stdio: 'inherit' });
for (const slice of slices) {
  rmSync(slice, { force: true });
}
console.log(`orbit-location: built ${helper}`);
