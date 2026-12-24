// Gathers the licences that must travel with a packaged Orbit into dist/licences: Orbit's own, and those
// of everything built into it. Packaging puts the folder in the app, and Settings › About opens it.
// Fails on a package with no licence file, or under a licence nobody has agreed to below.
import { copyFile, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const out = 'dist/licences';

/** Licences that ask only for credit (or, for MPL-2.0, that its own unchanged files stay available). */
const agreed = new Set([
  '0BSD',
  'Apache-2.0',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'ISC',
  'MIT',
  'MIT-0',
  'MPL-2.0',
  '(MIT OR EUPL-1.1+)',
  '(MPL-2.0 OR Apache-2.0)',
]);

const rule = '-'.repeat(80);

function check(name, licence) {
  if (!agreed.has(licence)) {
    throw new Error(
      `${name} is under ${licence ?? 'no stated licence'}: read it, then add it to scripts/licences.mjs.`,
    );
  }
}

/** The packages whose code a bundle holds, by folder. */
function foldersIn(metafile) {
  const folders = new Set();
  for (const output of Object.values(metafile.outputs)) {
    for (const [input, { bytesInOutput }] of Object.entries(output.inputs)) {
      const folder = /^(?:.*\/)?node_modules\/(?:@[^/]+\/)?[^/]+/.exec(input)?.[0];
      if (folder !== undefined && bytesInOutput > 0) {
        folders.add(folder);
      }
    }
  }
  return [...folders].sort();
}

async function noticeOf(folder) {
  const { name, version, license } = JSON.parse(await readFile(join(folder, 'package.json'), 'utf8'));
  check(name, license);
  const files = (await readdir(folder)).filter((file) => /^(licen[cs]e|notice|copying)/i.test(file)).sort();
  if (files.length === 0) {
    throw new Error(`${name} has no licence file to pass on.`);
  }
  const texts = await Promise.all(files.map((file) => readFile(join(folder, file), 'utf8')));
  return `${name} ${version} (${license})\nSource: https://www.npmjs.com/package/${name}/v/${version}\n\n${texts.join('\n\n').trim()}`;
}

/** What the Angular build lists for the screens; absent when only the main process was built. */
async function screens() {
  let text;
  try {
    text = await readFile('dist/renderer/3rdpartylicenses.txt', 'utf8');
  } catch {
    console.warn('licences: the screens are not built, so their licences are left out.');
    return [];
  }
  for (const [, name, licence] of text.matchAll(/^Package: (.+)\nLicense: "?(.*?)"?$/gm)) {
    check(name, licence);
  }
  return [`The screens\nSource of each: https://www.npmjs.com/package/<its name>\n\n${text.trim()}`];
}

/**
 * Writes dist/licences.
 * @param metafiles What esbuild says it bundled.
 */
export async function writeLicences(metafiles) {
  const folders = [
    ...new Set([...metafiles.flatMap(foldersIn), 'node_modules/@phosphor-icons/web', 'node_modules/pdfjs-dist']),
  ];
  const notices = [
    'Orbit is built on the open source software below. Orbit uses it unchanged, unless it says otherwise.\n' +
      'The browser engine, Chromium, has its own list: LICENSES.chromium.html, beside this file.',
    `Electron\nSource: https://github.com/electron/electron\n\n${(await readFile('node_modules/electron/LICENSE', 'utf8')).trim()}`,
    `EasyList and EasyPrivacy\n\n${(await readFile('src/main/browser/blocking/lists/NOTICE.txt', 'utf8')).trim()}`,
    `Poppins\n\n${(await readFile('src/pebble/fonts/poppins/OFL.txt', 'utf8')).trim()}`,
    ...(await Promise.all(folders.map(noticeOf))),
    ...(await screens()),
  ];
  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  await writeFile(join(out, 'THIRD-PARTY-NOTICES.txt'), `${notices.join(`\n\n${rule}\n`)}\n`);
  await copyFile('LICENSE', join(out, 'LICENSE.txt'));
  await copyFile('NOTICE', join(out, 'NOTICE.txt'));
  await copyFile('node_modules/electron/dist/LICENSES.chromium.html', join(out, 'LICENSES.chromium.html'));
}
