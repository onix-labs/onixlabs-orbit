import { expect, type Locator, test } from '@playwright/test';

import { OrbitApp } from './orbit-app';
import { chooseFromSidebarMenu } from './sidebar-menu';

test('connects another mail account only over encryption unless the user insists', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await chooseFromSidebarMenu(orbit.window, 'part-settings');
    await orbit.window.getByRole('tab', { name: 'Accounts' }).click();
    await orbit.window.getByTestId('add-mail-server').click();
    const dialog: Locator = orbit.window.getByTestId('mail-server-dialog');
    await dialog.getByLabel('Email address').fill('ada@fastmail.com');
    await dialog.getByLabel('Password').fill('app-password');

    // Orbit knows Fastmail's servers, encrypted from the first byte.
    await dialog.getByTestId('mail-server-edit').click();
    await expect(dialog.getByTestId('mail-server-settings')).toContainText('Orbit knows this provider’s servers.');
    await expect(dialog.getByLabel('Incoming (IMAP) server')).toHaveValue('imap.fastmail.com');
    await expect(dialog.getByLabel('IMAP port')).toHaveValue('993');
    await expect(dialog.getByLabel('Outgoing (SMTP) server')).toHaveValue('smtp.fastmail.com');

    // A server without encryption is refused, under a warning, until the user insists.
    await dialog.getByLabel('Incoming (IMAP) server').fill('127.0.0.1');
    await dialog.getByLabel('IMAP port').fill('1');
    await dialog.getByTestId('imap-security').locator('select').selectOption('none');
    await expect(dialog.getByTestId('mail-server-unencrypted')).toContainText('anyone on it');
    await dialog.getByTestId('mail-server-connect').click();
    await expect(dialog.getByTestId('mail-server-field-error')).toContainText('isn’t encrypted');

    // Insisting lets Orbit try; a server that isn't there is said plainly, and nothing is kept.
    // Playwright's own clicks hang inside a dialog here; a dispatched click is what a press does.
    await dialog.getByTestId('mail-server-allow-unencrypted').getByRole('switch').dispatchEvent('click');
    await expect(dialog.getByTestId('mail-server-allow-unencrypted').getByRole('switch')).toBeChecked();
    await dialog.getByTestId('mail-server-connect').dispatchEvent('click');
    await expect(dialog.getByTestId('mail-server-failure')).toContainText('Couldn’t reach 127.0.0.1', {
      timeout: 15_000,
    });
    await expect(orbit.window.getByTestId('account-imap')).toHaveCount(0);
  } finally {
    await orbit.dispose();
  }
});
