import { copyFile, mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import { expect, test } from '@playwright/test';

import { OrbitApp } from './orbit-app';
import { chooseFromSidebarMenu } from './sidebar-menu';

const fixtures: string = join(__dirname, '..', 'src', 'main', 'browser', 'browser-import', 'fixtures');

/** A made-up home folder with a Chrome profile, from the test profiles kept with the importer. */
async function homeWithChrome(): Promise<string> {
  const home: string = await mkdtemp(join(tmpdir(), 'orbit-home-'));
  const profile: string = join(home, 'Library/Application Support/Google/Chrome/Default');
  await mkdir(profile, { recursive: true });
  await copyFile(join(fixtures, 'chrome-bookmarks.json'), join(profile, 'Bookmarks'));
  const history: DatabaseSync = new DatabaseSync(join(profile, 'History'));
  history.exec(await readFile(join(fixtures, 'chrome-history.sql'), 'utf8'));
  history.close();
  return home;
}

test('offers to import from another browser on the new tab page, once, and from Settings', async (): Promise<void> => {
  const home: string = await homeWithChrome();
  const orbit: OrbitApp = await OrbitApp.launch(undefined, { ORBIT_OTHER_BROWSERS_HOME: home });
  try {
    await orbit.window.getByTestId('new-tab').click();
    await expect(orbit.window.getByTestId('import-offer')).toContainText('Import from Google Chrome (Default)');
    await orbit.window.getByTestId('import-offer-chrome/Default').click();
    await expect(orbit.window.getByTestId('import-offer-result')).toContainText(
      'Imported 3 bookmarks and 3 visits from Google Chrome',
    );

    // Offered once only.
    await orbit.window.getByTestId('new-tab').click();
    await expect(orbit.window.getByTestId('new-tab-page')).toBeVisible();
    await expect(orbit.window.getByTestId('import-offer')).toHaveCount(0);

    // Settings imports again, adding nothing twice.
    await chooseFromSidebarMenu(orbit.window, 'part-settings');
    await orbit.window.getByRole('tab', { name: 'Browser' }).click();
    await expect(orbit.window.getByTestId('other-browsers')).toContainText('Google Chrome');
    await orbit.window.getByTestId('other-import-chrome/Default').click();
    await expect(orbit.window.getByTestId('other-import-result')).toContainText(
      'Imported 0 bookmarks (3 you had already) and 0 visits',
    );
  } finally {
    await orbit.dispose();
    await rm(home, { recursive: true, force: true });
  }
});
