// Writes the file a running Orbit reads to find its next version (`src/main/updates/`), beside the zip
// it points at. The release workflow publishes both. Orbit refuses a feed that points anywhere else.
//
//   node scripts/update-feed.mjs [folder]     (default: release)
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const folder = process.argv[2] ?? 'release';
const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const zips = readdirSync(folder).filter((name) => name.endsWith('.zip'));
if (zips.length !== 1 || !zips[0].startsWith(`orbit-${version}-`)) {
  console.error(`Expected one zip of Orbit ${version} in ${folder}; found ${zips.join(', ') || 'none'}.`);
  process.exit(1);
}
const url = `https://github.com/onix-labs/onixlabs-orbit/releases/download/v${version}/${zips[0]}`;
const feed = {
  currentRelease: version,
  releases: [{ version, updateTo: { version, name: `Orbit ${version}`, url } }],
};
writeFileSync(join(folder, 'update-mac.json'), `${JSON.stringify(feed, null, 2)}\n`);
console.log(`update-mac.json: Orbit ${version}, ${url}`);
