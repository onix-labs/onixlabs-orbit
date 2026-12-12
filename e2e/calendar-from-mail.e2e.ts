import { expect, type Locator, test } from '@playwright/test';

import { OrbitApp } from './orbit-app';

// An event made from an ordinary email, against the pretend inbox.

test('makes an event from an email, which opens that email from its notes', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await orbit.window.getByTestId('part-mail').click();
    await orbit.window.getByTestId('message-row').filter({ hasText: 'Dinner on Saturday?' }).click();
    await expect(orbit.window.getByTestId('reading-pane')).toContainText('Dinner on Saturday?');
    await orbit.window.getByTestId('new-event-from-message').click();

    const dialog: Locator = orbit.window.getByTestId('event-dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByLabel('Title')).toHaveValue('Dinner on Saturday?');
    await expect(dialog.getByLabel('Notes')).toHaveValue(/Open it in Orbit: orbit:\/\/mail\/message\?/);
    await expect(dialog.getByRole('list', { name: 'People' })).toContainText('@');
    await dialog.getByTestId('event-save').click();
    await expect(dialog).toBeHidden();

    await orbit.window.keyboard.press('a');
    await orbit.window.getByTestId('agenda').getByText('Dinner on Saturday?').click();
    await expect(dialog).toBeVisible();
    await dialog.getByTestId('event-open-email').click();

    await expect(orbit.window.getByTestId('reading-pane')).toContainText('Dinner on Saturday?');
  } finally {
    await orbit.dispose();
  }
});
