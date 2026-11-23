import { expect, type Locator, test } from '@playwright/test';

import { OrbitApp } from './orbit-app';

// Mail without a connection, against the pretend inbox: its connection is taken away from inside the
// main process (ORBIT_PRETEND_OFFLINE, read only by an unpackaged Orbit).

async function openMail(orbit: OrbitApp): Promise<void> {
  await orbit.window.getByTestId('part-mail').click();
  await expect(orbit.window.getByTestId('message-row').first()).toBeVisible();
}

function row(orbit: OrbitApp, text: string): Locator {
  return orbit.window.getByTestId('message-row').filter({ hasText: text });
}

async function setOffline(orbit: OrbitApp, isOffline: boolean): Promise<void> {
  await orbit.application.evaluate((_electron: unknown, offline: boolean): void => {
    process.env['ORBIT_PRETEND_OFFLINE'] = offline ? '1' : '0';
  }, isOffline);
}

const archived: ReadonlyArray<string> = [
  'Dinner on Saturday?',
  'Your order #PP-55102 has shipped',
  'Invoice INV-2026-1042',
];

test('sends and archives offline, keeps it through a quit, and makes it all when back online', async (): Promise<void> => {
  const first: OrbitApp = await OrbitApp.launch();
  const dataFolder: string = first.dataFolder;
  try {
    await openMail(first);
    await setOffline(first, true);

    await first.window.locator('body').press('c');
    const dialog: Locator = first.window.getByTestId('compose-dialog');
    await dialog.getByLabel('To', { exact: true }).fill('Ada Lovelace <ada@example.com>');
    await dialog.getByLabel('Subject').fill('Written offline');
    await dialog.getByLabel('Message', { exact: true }).fill('Sent when the train gets in.');
    await dialog.getByTestId('compose-send').click();
    await expect(
      first.window.getByText('Orbit is offline, so the message waits in the outbox.', { exact: false }),
    ).toBeVisible();
    await expect(dialog).toHaveCount(0);

    for (const subject of archived) {
      await row(first, subject).click({ modifiers: ['ControlOrMeta'] });
    }
    await first.window.getByTestId('bulk-archive').click();
    for (const subject of archived) {
      await expect(row(first, subject)).toHaveCount(0);
    }
    await expect(first.window.getByTestId('mail-offline')).toContainText('Offline · 2 waiting');
  } finally {
    await first.close();
  }

  // Back with a connection: what waited goes on the first check.
  const second: OrbitApp = await OrbitApp.launch(dataFolder);
  try {
    await openMail(second);
    await expect(second.window.getByTestId('mail-offline')).toHaveCount(0, { timeout: 15_000 });
    for (const subject of archived) {
      await expect(row(second, subject)).toHaveCount(0);
    }
    await second.window.getByTestId('folder-sent').click();
    await expect(row(second, 'Written offline')).toHaveCount(1);
    await second.window.getByTestId('folder-archive').click();
    for (const subject of archived) {
      await expect(row(second, subject)).toHaveCount(1);
    }
  } finally {
    await second.dispose();
  }
});
