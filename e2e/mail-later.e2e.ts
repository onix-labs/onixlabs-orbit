import { expect, type Locator, test } from '@playwright/test';

import { OrbitApp } from './orbit-app';
import { chooseFromSidebarMenu } from './sidebar-menu';

// Undo Send, Send Later, Snooze and Pin, against the pretend inbox.

async function openMail(orbit: OrbitApp): Promise<void> {
  await orbit.window.getByTestId('part-mail').click();
  await expect(orbit.window.getByTestId('message-row').first()).toBeVisible();
}

function row(orbit: OrbitApp, text: string): Locator {
  return orbit.window.getByTestId('message-row').filter({ hasText: text });
}

async function write(orbit: OrbitApp, subject: string): Promise<Locator> {
  await orbit.window.locator('body').press('c');
  const dialog: Locator = orbit.window.getByTestId('compose-dialog');
  await dialog.getByLabel('To', { exact: true }).fill('Ada Lovelace <ada@example.com>');
  await dialog.getByLabel('Subject').fill(subject);
  await dialog.getByLabel('Message', { exact: true }).fill('Hello Ada');
  return dialog;
}

test('holds a message for Undo, sends nothing when undone, and sends once the time passes', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await chooseFromSidebarMenu(orbit.window, 'part-settings');
    await orbit.window.getByRole('tab', { name: 'Accounts' }).click();
    await orbit.window.getByTestId('undo-send').locator('select').selectOption('5');
    await orbit.window.getByTestId('settings-close').click();
    await openMail(orbit);

    const dialog: Locator = await write(orbit, 'Second thoughts');
    await dialog.getByTestId('compose-send').click();
    await expect(dialog).toBeHidden();
    await orbit.window.locator('.toast__action', { hasText: 'Undo' }).dispatchEvent('click');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByLabel('Subject')).toHaveValue('Second thoughts');

    await dialog.getByTestId('compose-send').click();
    await expect(orbit.window.getByText('Message sent')).toBeVisible({ timeout: 15_000 });
    await orbit.window.getByTestId('folder-sent').click();
    await expect(row(orbit, 'Second thoughts')).toHaveCount(1, { timeout: 15_000 });
  } finally {
    await orbit.dispose();
  }
});

test('sends a message later, lists it as scheduled, and takes it back to edit', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openMail(orbit);
    const dialog: Locator = await write(orbit, 'For the morning');
    await dialog.getByTestId('compose-send-later').click();
    await orbit.window.getByTestId('when-choice').filter({ hasText: 'Tomorrow morning' }).click();
    await expect(orbit.window.getByText('Orbit sends it, so leave it running then.', { exact: false })).toBeVisible();

    await orbit.window.getByTestId('show-scheduled').click();
    const line: Locator = orbit.window.getByTestId('later-line').filter({ hasText: 'For the morning' });
    await expect(line).toBeVisible();
    await line.getByTestId('later-edit').click();
    await expect(orbit.window.getByTestId('compose-dialog').getByLabel('Subject')).toHaveValue('For the morning');
  } finally {
    await orbit.dispose();
  }
});

test('snoozes a message out of the inbox and brings it back, and pins one to the top', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openMail(orbit);
    await row(orbit, 'Dinner on Saturday?').click();
    await orbit.window.getByTestId('snooze').click();
    await orbit.window.getByTestId('when-choice').filter({ hasText: 'Tomorrow morning' }).click();
    await expect(row(orbit, 'Dinner on Saturday?')).toHaveCount(0);

    await orbit.window.getByTestId('show-snoozed').click();
    await orbit.window
      .getByTestId('later-line')
      .filter({ hasText: 'Dinner on Saturday?' })
      .getByTestId('later-unsnooze')
      .click();
    await expect(row(orbit, 'Dinner on Saturday?')).toHaveCount(1);
    await expect(row(orbit, 'Dinner on Saturday?').getByLabel('Unread')).toHaveCount(1);

    await row(orbit, 'Invoice INV-2026-1042').click();
    await orbit.window.getByTestId('pin').click();
    await expect(orbit.window.getByTestId('message-row').first()).toContainText('Invoice INV-2026-1042');
    await expect(orbit.window.getByTestId('message-row').first().getByLabel('Pinned')).toHaveCount(1);
  } finally {
    await orbit.dispose();
  }
});
