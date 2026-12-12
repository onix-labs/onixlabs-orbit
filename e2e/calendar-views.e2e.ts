import { expect, type Locator, test } from '@playwright/test';

import { OrbitApp } from './orbit-app';

async function openCalendar(orbit: OrbitApp): Promise<void> {
  await orbit.window.getByTestId('part-calendar').click();
  await expect(orbit.window.getByTestId('calendar')).toBeVisible();
}

test('numbers weeks and shows a second time zone once chosen in settings', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openCalendar(orbit);
    await expect(orbit.window.getByTestId('second-zone-hours')).toHaveCount(0);
    await orbit.window.getByTestId('calendar-settings').click();
    const dialog: Locator = orbit.window.getByTestId('settings-dialog');
    await dialog.getByText('Show week numbers').click();
    await dialog.getByLabel('Second time zone').selectOption('Asia/Tokyo');
    await dialog.getByLabel('Hour height').selectOption('compact');
    await dialog.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(dialog).toBeHidden();

    await expect(orbit.window.getByTestId('second-zone-hours')).toBeVisible();
    await expect(orbit.window.getByTestId('second-zone-name')).not.toBeEmpty();
    await expect(orbit.window.getByTestId('mini-month').locator('.mini__week-number').first()).toHaveText(
      /^\s*\d+\s*$/,
    );
    await orbit.window.keyboard.press('m');
    await expect(orbit.window.getByTestId('month-week-0')).toHaveText(/^\s*\d+\s*$/);
  } finally {
    await orbit.dispose();
  }
});

test('shows the year with busy days, and opens a day from it', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openCalendar(orbit);
    await orbit.window.getByTestId('new-event').click();
    const event: Locator = orbit.window.getByTestId('event-dialog');
    await event.getByLabel('Title').fill('Year planning');
    await event.getByTestId('event-save').click();
    await expect(event).toBeHidden();

    await orbit.window.keyboard.press('y');
    const year: Locator = orbit.window.getByTestId('year-grid');
    await expect(year).toBeVisible();
    await expect(year.locator('.year__month')).toHaveCount(12);
    await expect(year.locator('[aria-current="date"]')).toHaveAttribute('aria-label', /1 event/);
    await year.locator('[aria-current="date"]').click();
    await expect(orbit.window.getByTestId('time-grid')).toBeVisible();
    await expect(orbit.window.getByTestId('time-grid')).toContainText('Year planning');
  } finally {
    await orbit.dispose();
  }
});
