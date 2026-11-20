import { expect, type Locator, test } from '@playwright/test';

import { OrbitApp } from './orbit-app';

async function openCalendar(orbit: OrbitApp): Promise<void> {
  await orbit.window.getByTestId('part-calendar').click();
  await expect(orbit.window.getByTestId('calendar')).toBeVisible();
}

test('opens the calendar on this week with Orbit’s own calendar', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openCalendar(orbit);
    await expect(orbit.window.getByTestId('time-grid')).toBeVisible();
    await expect(orbit.window.getByTestId('calendar-list')).toContainText('Orbit');
    await expect(orbit.window.getByTestId('now-line')).toBeVisible();
    // With no account connected, only Orbit's own and subscribed calendars are offered.
    await expect(orbit.window.getByTestId('accounts-hint')).toContainText(
      'Connect Microsoft, Google or iCloud in Settings › Accounts',
    );
  } finally {
    await orbit.dispose();
  }
});

test('keeps a new event across a restart', async (): Promise<void> => {
  const first: OrbitApp = await OrbitApp.launch();
  await openCalendar(first);
  await first.window.getByTestId('new-event').click();
  const dialog: Locator = first.window.getByTestId('event-dialog');
  await expect(dialog).toBeVisible();
  await dialog.getByLabel('Title').fill('Planning with Sam');
  await dialog.getByTestId('event-save').click();
  await expect(dialog).toBeHidden();
  await first.window.keyboard.press('a');
  await expect(first.window.getByTestId('agenda')).toContainText('Planning with Sam');
  await first.close();

  const second: OrbitApp = await OrbitApp.launch(first.dataFolder);
  try {
    await openCalendar(second);
    await second.window.keyboard.press('a');
    await expect(second.window.getByTestId('agenda')).toContainText('Planning with Sam');
  } finally {
    await second.dispose();
  }
});

test('switches views from the keyboard and the toolbar', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openCalendar(orbit);
    await orbit.window.keyboard.press('m');
    await expect(orbit.window.getByTestId('month-grid')).toBeVisible();
    const title: string = (await orbit.window.getByTestId('calendar-title').textContent()) ?? '';
    await orbit.window.getByTestId('next').click();
    await expect(orbit.window.getByTestId('calendar-title')).not.toHaveText(title);
    await orbit.window.keyboard.press('t');
    await expect(orbit.window.getByTestId('calendar-title')).toHaveText(title);
    await orbit.window.keyboard.press('d');
    await expect(orbit.window.getByTestId('time-grid')).toBeVisible();
  } finally {
    await orbit.dispose();
  }
});

test('adds a calendar of Orbit’s own', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openCalendar(orbit);
    await orbit.window.getByTestId('add-calendar').click();
    const dialog: Locator = orbit.window.getByTestId('add-calendar-dialog');
    await dialog.getByLabel('Name').fill('Running');
    await dialog.getByRole('button', { name: 'Add', exact: true }).click();
    await expect(orbit.window.getByTestId('calendar-list')).toContainText('Running');
  } finally {
    await orbit.dispose();
  }
});
