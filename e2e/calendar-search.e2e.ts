import { expect, type Locator, test } from '@playwright/test';

import { FakeCalDavServer } from './fake-caldav-server';
import { OrbitApp } from './orbit-app';
import { closeSettings } from './settings-window';
import { chooseFromSidebarMenu } from './sidebar-menu';

const day: number = 86_400_000;

/** An iCalendar UTC time, a number of days from now, at 10:00. */
function icsTime(daysFromNow: number, hour: number = 10): string {
  const date: Date = new Date(Date.now() + daysFromNow * day);
  const ymd: string = `${String(date.getUTCFullYear())}${String(date.getUTCMonth() + 1).padStart(2, '0')}${String(date.getUTCDate()).padStart(2, '0')}`;
  return `${ymd}T${String(hour).padStart(2, '0')}0000Z`;
}

function event(uid: string, summary: string, daysFromNow: number, extra: ReadonlyArray<string>): ReadonlyArray<string> {
  return [
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTART:${icsTime(daysFromNow)}`,
    `DTEND:${icsTime(daysFromNow, 11)}`,
    `SUMMARY:${summary}`,
    ...extra,
    'END:VEVENT',
  ];
}

async function importEvents(orbit: OrbitApp): Promise<void> {
  const ics: string = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    ...event('check-up@example.com', 'Check-up', -30, ['DESCRIPTION:Bring the X-ray for the orthodontist']),
    ...event('review@example.com', 'Team review', -70, ['RRULE:FREQ=WEEKLY']),
    ...event('lunch@example.com', 'Lunch', 3, ['LOCATION:Smile Studio']),
    'END:VCALENDAR',
  ].join('\r\n');
  await orbit.window.getByTestId('add-calendar').click();
  const dialog: Locator = orbit.window.getByTestId('add-calendar-dialog');
  await dialog.getByText('Import .ics').click();
  await dialog
    .getByTestId('import-file')
    .setInputFiles({ name: 'events.ics', mimeType: 'text/calendar', buffer: Buffer.from(ics) });
  await dialog.getByRole('button', { name: 'Import', exact: true }).click();
  await expect(dialog).toBeHidden();
}

test('finds events by their notes and place, a repeating one once, and opens one on its day', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await orbit.window.getByTestId('part-calendar').click();
    await expect(orbit.window.getByTestId('calendar')).toBeVisible();
    await importEvents(orbit);
    const field: Locator = orbit.window.getByTestId('calendar-search').locator('input');
    const results: Locator = orbit.window.getByTestId('calendar-search-results');

    await orbit.window.keyboard.press('/');
    await expect(field).toBeFocused();
    await field.fill('orthodontist');
    await expect(results.getByTestId('calendar-search-past')).toContainText('Check-up');
    await expect(results.getByTestId('calendar-search-result')).toHaveCount(1);

    await field.fill('smile');
    await expect(results.getByTestId('calendar-search-upcoming')).toContainText('Lunch');

    await field.fill('review');
    await expect(results.getByTestId('calendar-search-upcoming')).toContainText('Team review');
    await expect(results.getByTestId('calendar-search-result')).toHaveCount(1);
    await expect(results.getByTestId('calendar-search-past')).toHaveCount(0);

    await results.getByTestId('calendar-search-result').click();
    const dialog: Locator = orbit.window.getByTestId('event-dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByLabel('Title')).toHaveValue('Team review');
    await expect(results).toBeHidden();
    await expect(field).toHaveValue('');
  } finally {
    await orbit.dispose();
  }
});

test('asks the account for older events beyond what is kept, and opens one on its day', async (): Promise<void> => {
  const email: string = 'ada@nextcloud.example';
  const password: string = 'app-password-for-orbit';
  const server: FakeCalDavServer = await FakeCalDavServer.start(email, password, 'Family dinner', 'Passport renewal');
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await chooseFromSidebarMenu(orbit.window, 'part-settings');
    await orbit.window.getByRole('tab', { name: 'Accounts' }).click();
    await orbit.window.getByTestId('add-calendar-server').click();
    const connect: Locator = orbit.window.getByTestId('calendar-server-dialog');
    await connect.getByLabel('Email address').fill(email);
    await connect.getByLabel('Password').fill(password);
    await connect.getByLabel('Server address').fill(server.url);
    // Playwright's own clicks hang inside a dialog here; a dispatched click is what a press does.
    await connect.getByTestId('calendar-server-allow-unencrypted').getByRole('switch').dispatchEvent('click');
    await connect.getByTestId('calendar-server-connect').dispatchEvent('click');
    await expect(connect).toBeHidden({ timeout: 15_000 });
    await closeSettings(orbit.window);
    await orbit.window.getByTestId('part-calendar').click();
    await expect(orbit.window.getByTestId('calendar-list')).toContainText('Family', { timeout: 15_000 });

    const field: Locator = orbit.window.getByTestId('calendar-search').locator('input');
    const results: Locator = orbit.window.getByTestId('calendar-search-results');
    await field.fill('passport');
    await expect(results.getByTestId('calendar-search-past')).toContainText('Passport renewal', { timeout: 15_000 });
    await expect(results.getByTestId('calendar-search-accounts')).toBeHidden();

    await results.getByTestId('calendar-search-result').click();
    const dialog: Locator = orbit.window.getByTestId('event-dialog');
    await expect(dialog).toBeVisible({ timeout: 15_000 });
    await expect(dialog.getByLabel('Title')).toHaveValue('Passport renewal');
  } finally {
    await orbit.dispose();
    await server.stop();
  }
});

test('empties the search with Escape and goes back to the calendar', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await orbit.window.getByTestId('part-calendar').click();
    await expect(orbit.window.getByTestId('calendar')).toBeVisible();
    const field: Locator = orbit.window.getByTestId('calendar-search').locator('input');

    await field.fill('nothing like this');
    await expect(orbit.window.getByTestId('calendar-search-results')).toContainText('Nothing matches');
    await field.press('Escape');

    await expect(orbit.window.getByTestId('calendar-search-results')).toBeHidden();
    await expect(orbit.window.getByTestId('time-grid')).toBeVisible();
  } finally {
    await orbit.dispose();
  }
});
