import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { expect, type Page, test } from '@playwright/test';

import { OrbitApp } from './orbit-app';
import { OrbitUi } from './orbit-ui';

const picture: Buffer = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');

// A page that tries what a local page shouldn't manage: a picture beside it (allowed), one above its
// folder and a hidden one beside it (refused), reading a file beside it (Chromium refuses), and
// Orbit's own pages (no such scheme in the browser). Its style and script sit in a folder beside it,
// as a saved page keeps them, and must work with Electron's GrantFileProtocolExtraPrivileges fuse
// off, as it is in the packaged app and in the e2e container (scripts/e2e-docker.mjs).
const page: string = `<!doctype html><html><head><meta charset="utf-8"><title>Local page</title>
<link rel="stylesheet" href="page_files/style.css"><script src="page_files/script.js"></script></head><body>
<h1>Local page</h1><p id="script-state">waiting</p>
<img id="beside" src="beside.gif"><img id="above" src="../above.gif"><img id="hidden" src=".hidden.gif">
<p id="beside-state">waiting</p><p id="above-state">waiting</p><p id="hidden-state">waiting</p>
<p id="read-state">waiting</p><p id="orbit-state">waiting</p>
<p><a id="next" href="next.html">Next page</a></p>
<script>
  for (const id of ['beside', 'above', 'hidden']) {
    const image = document.getElementById(id);
    const state = document.getElementById(id + '-state');
    image.onload = () => { state.textContent = 'loaded'; };
    image.onerror = () => { state.textContent = 'refused'; };
  }
  const settle = (id, promise) => promise.then(
    () => { document.getElementById(id).textContent = 'read'; },
    () => { document.getElementById(id).textContent = 'refused'; },
  );
  settle('read-state', fetch('beside.txt').then((response) => response.text()));
  settle('orbit-state', fetch('app://orbit/index.html').then((response) => response.text()));
</script></body></html>`;

test('opens a local page the user opened, showing only the files beside it', async (): Promise<void> => {
  const folder: string = await mkdtemp(join(tmpdir(), 'orbit-local-'));
  const site: string = join(folder, 'site');
  await mkdir(join(site, 'page_files'), { recursive: true });
  await Promise.all([
    writeFile(join(site, 'page_files', 'style.css'), 'h1 { color: rgb(0, 128, 0); }'),
    writeFile(
      join(site, 'page_files', 'script.js'),
      "addEventListener('DOMContentLoaded', () => { document.getElementById('script-state').textContent = 'ran'; });",
    ),
    writeFile(join(site, 'page.html'), page),
    writeFile(join(site, 'next.html'), '<!doctype html><title>Next</title><h1>Next page</h1>'),
    writeFile(join(site, 'beside.gif'), picture),
    writeFile(join(site, '.hidden.gif'), picture),
    writeFile(join(site, 'beside.txt'), 'beside'),
    writeFile(join(folder, 'above.gif'), picture),
  ]);
  // Launched with the page, as Windows and Linux open a file (a Mac's Finder sends `open-file`).
  const orbit: OrbitApp = await OrbitApp.launch(undefined, {}, [join(site, 'page.html')]);
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    const local: Page = await ui.webPage('page.html');
    await expect(local.locator('h1')).toHaveText('Local page');
    await expect(local.locator('h1')).toHaveCSS('color', 'rgb(0, 128, 0)');
    await expect(local.locator('#script-state')).toHaveText('ran');
    await expect(local.locator('#beside-state')).toHaveText('loaded');
    await expect(local.locator('#above-state')).toHaveText('refused');
    await expect(local.locator('#hidden-state')).toHaveText('refused');
    await expect(local.locator('#read-state')).toHaveText('refused');
    await expect(local.locator('#orbit-state')).toHaveText('refused');

    await local.locator('#next').click();
    await expect((await ui.webPage('next.html')).locator('h1')).toHaveText('Next page');
  } finally {
    await orbit.dispose();
    await rm(folder, { recursive: true, force: true });
  }
});
