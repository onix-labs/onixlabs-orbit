import { expect, type Locator, test } from '@playwright/test';

import { FakeCalDavServer } from './fake-caldav-server';
import { OrbitApp } from './orbit-app';
import { closeSettings } from './settings-window';
import { chooseFromSidebarMenu } from './sidebar-menu';

const email: string = 'ada@icloud.example';
const password: string = 'abcd-efgh-ijkl-mnop';

test('connects iCloud with an app-specific password and shows its calendars', async (): Promise<void> => {
  const iCloud: FakeCalDavServer = await FakeCalDavServer.start(email, password, 'Family dinner');
  // The stand-in is honoured only because this build is unpackaged.
  const orbit: OrbitApp = await OrbitApp.launch(undefined, { ORBIT_ICLOUD_CALDAV_URL: iCloud.url });
  try {
    await chooseFromSidebarMenu(orbit.window, 'part-settings');
    await orbit.window.getByRole('tab', { name: 'Accounts' }).click();
    await orbit.window.getByTestId('add-icloud').click();
    const dialog: Locator = orbit.window.getByTestId('icloud-dialog');
    await expect(dialog).toContainText('App-Specific Passwords');
    await dialog.getByLabel('Apple Account email').fill(email);

    // An Apple Account password is refused before it leaves the window.
    await dialog.getByLabel('App-specific password').fill('Correct horse 1!');
    await dialog.getByTestId('icloud-connect').click();
    await expect(dialog).toContainText('16 letters');
    expect(iCloud.refused).toBe(0);

    // A wrong app-specific password is refused by iCloud, and nothing is kept.
    await dialog.getByLabel('App-specific password').fill('wxyz-wxyz-wxyz-wxyz');
    await dialog.getByTestId('icloud-connect').click();
    await expect(dialog.getByTestId('icloud-failure')).toContainText('iCloud refused');
    expect(iCloud.refused).toBe(1);
    await expect(orbit.window.getByTestId('account-icloud')).toHaveCount(0);

    await dialog.getByLabel('App-specific password').fill(password);
    await dialog.getByTestId('icloud-connect').click();
    await expect(dialog).toBeHidden();
    await expect(orbit.window.getByTestId('account-icloud')).toContainText(email);
    await expect(orbit.window.getByTestId('account-icloud')).toContainText('Ada Lovelace');

    await closeSettings(orbit.window);

    // The calendar picks the new account up without a restart.
    await orbit.window.getByTestId('part-calendar').click();
    await expect(orbit.window.getByTestId('calendar-list')).toContainText('Family', { timeout: 15_000 });
    await orbit.window.keyboard.press('a');
    await expect(orbit.window.getByTestId('agenda')).toContainText('Family dinner');

    // Removing the account takes its calendars with it.
    await chooseFromSidebarMenu(orbit.window, 'part-settings');
    await orbit.window.getByRole('tab', { name: 'Accounts' }).click();
    await orbit.window.getByTestId('remove-icloud').click();
    await orbit.window.getByRole('button', { name: 'Remove', exact: true }).click();
    await expect(orbit.window.getByTestId('account-icloud')).toHaveCount(0);
    await closeSettings(orbit.window);
    await orbit.window.getByTestId('part-calendar').click();
    await expect(orbit.window.getByTestId('calendar-list')).not.toContainText('Family');
  } finally {
    await orbit.dispose();
    await iCloud.stop();
  }
});
