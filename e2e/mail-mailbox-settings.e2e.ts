import { expect, type Locator, test } from '@playwright/test';

import { OrbitApp } from './orbit-app';
import { chooseFromSidebarMenu } from './sidebar-menu';

// Out-of-office replies, rules and blocking, against the pretend inbox, which keeps them in the
// main process as Outlook would. Graph and Gmail are covered by the unit tests' fake servers.

async function openAccounts(orbit: OrbitApp): Promise<void> {
  await chooseFromSidebarMenu(orbit.window, 'part-settings');
  await orbit.window.getByRole('tab', { name: 'Accounts' }).click();
}

test('turns an out-of-office reply on, shows it in Mail, and turns it off there', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openAccounts(orbit);
    await orbit.window.getByTestId('auto-reply-pretend').click();
    const dialog: Locator = orbit.window.getByTestId('auto-reply-dialog');
    // Pebble's inputs are visually hidden, so Playwright never finds them clickable; click them directly.
    await dialog.getByTestId('radio-on').dispatchEvent('click');
    await expect(dialog.getByTestId('radio-on')).toBeChecked();
    await dialog.getByLabel('Reply to people in your organisation').fill('Away until January.');
    await dialog.getByTestId('auto-reply-save').click();
    await expect(dialog).toBeHidden();

    // Settings hides the side strip.
    await orbit.window.getByTestId('settings-close').click();
    await orbit.window.getByTestId('part-mail').click();
    const banner: Locator = orbit.window.getByText('Out of office is on');
    await expect(banner).toBeVisible();
    await orbit.window.getByTestId('auto-reply-turn-off').click();
    await expect(banner).toHaveCount(0);
  } finally {
    await orbit.dispose();
  }
});

test('adds a rule, turns it off, and blocks a sender from a message', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openAccounts(orbit);
    await orbit.window.getByTestId('rules-pretend').click();
    const dialog: Locator = orbit.window.getByTestId('mail-rules-dialog');
    await dialog.getByTestId('rule-add').click();
    await dialog.getByLabel('Name').fill('Shop');
    await dialog.getByLabel('From').fill('shop@example.com');
    await dialog.getByTestId('rule-read').getByRole('checkbox').dispatchEvent('click');
    await dialog.getByTestId('rule-save').click();
    await expect(dialog.getByTestId('rules-list')).toContainText('From shop@example.com → mark read');
    await dialog.getByTestId('rule-toggle').getByRole('switch').dispatchEvent('click');
    await expect(dialog.getByTestId('rule-toggle').getByRole('switch')).not.toBeChecked();
    await dialog.getByTestId('rules-close').click();

    // Settings hides the side strip.
    await orbit.window.getByTestId('settings-close').click();
    await orbit.window.getByTestId('part-mail').click();
    await orbit.window.getByTestId('message-row').first().click();
    await orbit.window.getByTestId('block-sender').click();
    await orbit.window.getByTestId('confirm-ok').click();
    await expect(orbit.window.getByText(/^Blocked /)).toBeVisible();

    await openAccounts(orbit);
    await orbit.window.getByTestId('rules-pretend').click();
    await expect(orbit.window.getByTestId('rules-list')).toContainText('→ mark read, delete');
  } finally {
    await orbit.dispose();
  }
});

test('reports a message as phishing, after asking, and moves it to Junk', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await orbit.window.getByTestId('part-mail').click();
    const rows: Locator = orbit.window.getByTestId('message-row');
    await rows.first().click();
    await orbit.window.getByTestId('report-phishing').click();
    await expect(orbit.window.getByText('Report this message as phishing?')).toBeVisible();
    await orbit.window.getByTestId('confirm-ok').click();
    await expect(orbit.window.getByText('Reported and moved to Junk')).toBeVisible();
  } finally {
    await orbit.dispose();
  }
});
