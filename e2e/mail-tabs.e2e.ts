import { expect, type Locator, test } from '@playwright/test';

import { OrbitApp } from './orbit-app';

// The inbox's tabs, as the service sorted the mail (the pretend inbox sorts as Gmail does).

function row(orbit: OrbitApp, text: string): Locator {
  return orbit.window.getByTestId('message-row').filter({ hasText: text });
}

test('shows the inbox tabs the service sorted mail into, and keeps the one chosen', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await orbit.window.getByTestId('part-mail').click();
    await expect(orbit.window.getByTestId('message-row').first()).toBeVisible();
    const tabs: Locator = orbit.window.getByTestId('inbox-tabs');
    await expect(tabs.getByRole('tab')).toHaveText(['All', 'Primary', 'Promotions', 'Updates']);
    await expect(tabs.getByRole('tab', { name: 'All' })).toHaveAttribute('aria-selected', 'true');

    await tabs.getByRole('tab', { name: 'Promotions' }).click();
    await expect(row(orbit, 'Issue 142: Calm interfaces')).toHaveCount(1);
    await expect(row(orbit, 'Dinner on Saturday?')).toHaveCount(0);

    // Mail the service didn't sort shows in Primary, with mail from people.
    await tabs.getByRole('tab', { name: 'Primary' }).click();
    await expect(row(orbit, 'Dinner on Saturday?')).toHaveCount(1);
    await expect(row(orbit, 'Issue 142: Calm interfaces')).toHaveCount(0);
    await expect(row(orbit, 'Your order #PP-55102 has shipped')).toHaveCount(0);

    // Another folder has no tabs; back in the inbox, the tab chosen is still chosen.
    await orbit.window.locator('[data-folder="Sent"]').first().click();
    await expect(orbit.window.getByTestId('inbox-tabs')).toHaveCount(0);
    await orbit.window.locator('[data-folder="Inbox"]').first().click();
    await expect(tabs.getByRole('tab', { name: 'Primary' })).toHaveAttribute('aria-selected', 'true');
  } finally {
    await orbit.dispose();
  }
});
