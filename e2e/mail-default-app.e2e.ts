import { expect, type Locator, test } from '@playwright/test';

import { OrbitApp } from './orbit-app';
import { chooseFromSidebarMenu } from './sidebar-menu';

// Orbit as the Mac's mail app: an email link another app hands it (as macOS does with `open-url`)
// starts a message, filled in, and never sends or attaches anything.

async function handOver(orbit: OrbitApp, url: string): Promise<void> {
  await orbit.application.evaluate(({ app }, link: string): void => {
    app.emit('open-url', { preventDefault: (): void => undefined }, link);
  }, url);
}

test('starts a filled-in message from an email link in another app, never attaching or sending', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await orbit.window.getByTestId('part-mail').click();
    await expect(orbit.window.getByTestId('message-row').first()).toBeVisible();

    await handOver(
      orbit,
      'mailto:ada@example.com?cc=grace@example.com&subject=Engines&body=How%20is%20it%3F&attach=%2Fetc%2Fpasswd&attachment=file:///etc/hosts',
    );

    const dialog: Locator = orbit.window.getByTestId('compose-dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByLabel('Subject')).toHaveValue('Engines');
    await expect(dialog.getByTestId('address-chip')).toContainText(['ada@example.com', 'grace@example.com']);
    await expect(dialog.getByTestId('mail-editor')).toContainText('How is it?');
    await expect(dialog.getByTestId('compose-file')).toHaveCount(0);
    await orbit.window.getByTestId('folder-sent').click();
    await expect(orbit.window.getByTestId('message-row').filter({ hasText: 'Engines' })).toHaveCount(0);
  } finally {
    await orbit.dispose();
  }
});

test('turns away a link far too long, and says in Settings who is the mail app', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await orbit.window.getByTestId('part-mail').click();
    await expect(orbit.window.getByTestId('message-row').first()).toBeVisible();

    await handOver(orbit, `mailto:ada@example.com?body=${'x'.repeat(40_000)}`);
    await expect(orbit.window.getByTestId('compose-dialog')).toHaveCount(0);

    await chooseFromSidebarMenu(orbit.window, 'part-settings');
    await orbit.window.getByRole('tab', { name: 'Accounts' }).click();
    // An unpackaged Orbit can't become the Mac's mail app, and says so.
    await expect(orbit.window.getByTestId('default-mail-app')).toContainText('Only the installed Orbit');
  } finally {
    await orbit.dispose();
  }
});
