import { expect, type Locator, test } from '@playwright/test';

import { FakeCalDavServer } from './fake-caldav-server';
import { OrbitApp } from './orbit-app';
import { closeSettings } from './settings-window';
import { chooseFromSidebarMenu } from './sidebar-menu';

const email: string = 'ada@nextcloud.example';
const password: string = 'app-password-for-orbit';

test('connects another CalDAV calendar account, not iCloud, and shows its calendars', async (): Promise<void> => {
  // The same stand-in server, here as a calendar server of the user's own: Orbit is not told it
  // is iCloud, so it is reached only through the address typed below.
  const server: FakeCalDavServer = await FakeCalDavServer.start(email, password, 'Family dinner');
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await chooseFromSidebarMenu(orbit.window, 'part-settings');
    await orbit.window.getByRole('tab', { name: 'Accounts' }).click();
    await orbit.window.getByTestId('add-calendar-server').click();
    const dialog: Locator = orbit.window.getByTestId('calendar-server-dialog');
    await dialog.getByLabel('Email address').fill(email);
    await dialog.getByLabel('Password').fill('not-the-password');
    await dialog.getByLabel('Server address').fill(server.url);

    // The stand-in has no encryption: refused, under a warning, until the user insists.
    await expect(dialog.getByTestId('calendar-server-unencrypted')).toContainText('anyone on it');
    await dialog.getByTestId('calendar-server-connect').dispatchEvent('click');
    await expect(dialog.getByTestId('calendar-server-field-error')).toContainText('isn’t encrypted');
    expect(server.refused).toBe(0);

    // Playwright's own clicks hang inside a dialog here; a dispatched click is what a press does.
    await dialog.getByTestId('calendar-server-allow-unencrypted').getByRole('switch').dispatchEvent('click');
    await expect(dialog.getByTestId('calendar-server-allow-unencrypted').getByRole('switch')).toBeChecked();

    // A wrong password is refused by the server, and nothing is kept.
    await dialog.getByTestId('calendar-server-connect').dispatchEvent('click');
    await expect(dialog.getByTestId('calendar-server-failure')).toContainText('refused', { timeout: 15_000 });
    expect(server.refused).toBe(1);
    await expect(orbit.window.getByTestId('account-caldav')).toHaveCount(0);

    await dialog.getByLabel('Password').fill(password);
    await dialog.getByTestId('calendar-server-connect').dispatchEvent('click');
    await expect(dialog).toBeHidden({ timeout: 15_000 });
    await expect(orbit.window.getByTestId('account-caldav')).toContainText(email);
    await expect(orbit.window.getByTestId('account-caldav')).toContainText('Calendar server');

    await closeSettings(orbit.window);

    // The calendar picks the new account up without a restart.
    await orbit.window.getByTestId('part-calendar').click();
    await expect(orbit.window.getByTestId('calendar-list')).toContainText('Family', { timeout: 15_000 });
    await orbit.window.keyboard.press('a');
    await expect(orbit.window.getByTestId('agenda')).toContainText('Family dinner');
    expect(server.refused).toBe(1);

    // Removing the account takes its calendars with it.
    await chooseFromSidebarMenu(orbit.window, 'part-settings');
    await orbit.window.getByRole('tab', { name: 'Accounts' }).click();
    await orbit.window.getByTestId('remove-caldav').click();
    await orbit.window.getByRole('button', { name: 'Remove', exact: true }).click();
    await expect(orbit.window.getByTestId('account-caldav')).toHaveCount(0);
    await closeSettings(orbit.window);
    await orbit.window.getByTestId('part-calendar').click();
    await expect(orbit.window.getByTestId('calendar-list')).not.toContainText('Family');
  } finally {
    await orbit.dispose();
    await server.stop();
  }
});
