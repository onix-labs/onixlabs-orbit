import { expect, type Locator, type Page, test } from '@playwright/test';

import { chooseMenuItem } from './choose-menu-item';
import { FakeCalDavServer } from './fake-caldav-server';
import { OrbitApp } from './orbit-app';
import { OrbitUi } from './orbit-ui';
import { closeSettings } from './settings-window';
import { chooseFromSidebarMenu } from './sidebar-menu';

// Changing events in place: dragging them in every view (past midnight and across a change of the
// clocks too), copying with ⌥, the right-click menu, the Delete key, and undoing all of it, on this
// computer and in the account.

const day: number = 86_400_000;

/** A date as the views name it (`YYYY-MM-DD`), in UTC, the zone these tests run Orbit in. */
function dayKey(instant: number): string {
  return new Date(instant).toISOString().slice(0, 10);
}

function compact(instant: number): string {
  return new Date(instant)
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '');
}

/** Midnight UTC on the Monday of the week holding `instant`. */
function mondayOf(instant: number): number {
  const midnight: number = Math.floor(instant / day) * day;
  return midnight - ((new Date(midnight).getUTCDay() + 6) % 7) * day;
}

function event(uid: string, title: string, start: string, end: string): string {
  return ['BEGIN:VEVENT', `UID:${uid}`, start, end, `SUMMARY:${title}`, 'END:VEVENT'].join('\r\n');
}

async function openCalendar(orbit: OrbitApp): Promise<void> {
  await orbit.window.getByTestId('part-calendar').click();
  await expect(orbit.window.getByTestId('time-grid')).toBeVisible();
  // The part's view transition takes pointer events until it ends (they land on <html>).
  await expect
    .poll(async (): Promise<number> =>
      orbit.window.evaluate(
        (): number => document.getAnimations().filter((a: Animation): boolean => a.playState === 'running').length,
      ),
    )
    .toBe(0);
}

async function importEvents(orbit: OrbitApp, events: ReadonlyArray<string>): Promise<void> {
  const ics: string = ['BEGIN:VCALENDAR', 'VERSION:2.0', ...events, 'END:VCALENDAR'].join('\r\n');
  await orbit.window.getByTestId('add-calendar').click();
  const dialog: Locator = orbit.window.getByTestId('add-calendar-dialog');
  await dialog.getByText('Import .ics').click();
  await dialog
    .getByTestId('import-file')
    .setInputFiles({ name: 'events.ics', mimeType: 'text/calendar', buffer: Buffer.from(ics) });
  // The file is read before Import can take it.
  await expect(dialog).toContainText('events.ics');
  await dialog.getByRole('button', { name: 'Import', exact: true }).click();
  await expect(dialog).toBeHidden();
}

function blocks(orbit: OrbitApp, title: string): Locator {
  return orbit.window.getByTestId('time-grid').locator('.grid-event').filter({ hasText: title });
}

/** Where in its column an event's block starts: a style matching its start, as a share of the day. */
function startsAt(hour: number): RegExp {
  const share: string = String((hour / 24) * 100)
    .slice(0, 5)
    .replace('.', '\\.');
  return new RegExp(`top: ${share}`);
}

function inColumn(orbit: OrbitApp, key: string, title: string): Locator {
  return orbit.window.getByTestId(`column-${key}`).locator('.grid-event').filter({ hasText: title });
}

/** Scrolls the hours so that an hour is near the top. */
async function showHour(orbit: OrbitApp, hour: number): Promise<void> {
  await orbit.window.locator('.grid__scroll').evaluate((element: Element, at: number): void => {
    element.scrollTop = (element.scrollHeight / 24) * at;
  }, hour);
}

/** Where an hour of a day is on screen, in the middle of the day's column. */
async function pointOf(orbit: OrbitApp, key: string, hour: number): Promise<readonly [number, number]> {
  const box: { x: number; y: number; width: number; height: number } | null = await orbit.window
    .getByTestId(`column-${key}`)
    .boundingBox();
  if (box === null) {
    throw new Error(`The column for ${key} is not on screen.`);
  }
  return [box.x + box.width / 2, box.y + (box.height / 24) * hour];
}

async function drag(page: Page, from: readonly [number, number], to: readonly [number, number]): Promise<void> {
  await page.mouse.move(from[0], from[1]);
  await page.mouse.down();
  await page.mouse.move((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, { steps: 4 });
  await page.mouse.move(to[0], to[1], { steps: 4 });
  await page.mouse.up();
}

test('drags an event past midnight, and ⌘Z puts it back', async (): Promise<void> => {
  test.setTimeout(60_000);
  const orbit: OrbitApp = await OrbitApp.launch(undefined, { TZ: 'UTC' });
  try {
    await openCalendar(orbit);
    // Wednesday of this week, 22:00 to 23:00.
    const wednesday: number = mondayOf(Date.now()) + 2 * day;
    await importEvents(orbit, [
      event(
        'late@e2e',
        'Late call',
        `DTSTART:${compact(wednesday + 22 * 3_600_000)}`,
        `DTEND:${compact(wednesday + 23 * 3_600_000)}`,
      ),
    ]);
    await expect(blocks(orbit, 'Late call')).toHaveCount(1);
    await showHour(orbit, 20);

    // Grab it at 22:15 and drop it an hour and a half later: 23:30 to 00:30 on Thursday.
    await drag(
      orbit.window,
      await pointOf(orbit, dayKey(wednesday), 22.25),
      await pointOf(orbit, dayKey(wednesday), 23.75),
    );
    await expect(inColumn(orbit, dayKey(wednesday + day), 'Late call')).toHaveCount(1);
    await expect(inColumn(orbit, dayKey(wednesday), 'Late call')).toHaveCount(1);
    await expect(inColumn(orbit, dayKey(wednesday), 'Late call')).toHaveAttribute('style', startsAt(23.5));

    await orbit.window.keyboard.press('ControlOrMeta+z');
    await expect(inColumn(orbit, dayKey(wednesday + day), 'Late call')).toHaveCount(0);
    await expect(inColumn(orbit, dayKey(wednesday), 'Late call')).toHaveAttribute('style', startsAt(22));

    await orbit.window.keyboard.press('ControlOrMeta+Shift+z');
    await expect(inColumn(orbit, dayKey(wednesday + day), 'Late call')).toHaveCount(1);
    expect(orbit.problems.seen).toEqual([]);
  } finally {
    await orbit.dispose();
  }
});

test('drags an event across a change of the clocks and keeps its hour', async (): Promise<void> => {
  test.setTimeout(90_000);
  const orbit: OrbitApp = await OrbitApp.launch(undefined, { TZ: 'Europe/London' });
  try {
    await openCalendar(orbit);
    // The clocks go forward in the small hours of Sunday 28 March 2027. Saturday's 09:00 is GMT.
    await importEvents(orbit, [event('gym@e2e', 'Gym', 'DTSTART:20270327T090000Z', 'DTEND:20270327T100000Z')]);
    const weeks: number = Math.round((mondayOf(Date.parse('2027-03-27T12:00:00Z')) - mondayOf(Date.now())) / (7 * day));
    for (let step: number = 0; step < weeks; step++) {
      await orbit.window.getByTestId('next').click();
    }
    await expect(blocks(orbit, 'Gym')).toHaveCount(1);
    await showHour(orbit, 8);

    await drag(orbit.window, await pointOf(orbit, '2027-03-27', 9.25), await pointOf(orbit, '2027-03-28', 9.25));
    await expect(inColumn(orbit, '2027-03-28', 'Gym')).toHaveCount(1);

    // Still nine o’clock on the wall clock, now British Summer Time.
    await inColumn(orbit, '2027-03-28', 'Gym').click();
    const dialog: Locator = orbit.window.getByTestId('event-dialog');
    await expect(dialog.getByTestId('event-start-time').locator('input')).toHaveValue('09:00');
    await expect(dialog.getByTestId('event-end-time').locator('input')).toHaveValue('10:00');
  } finally {
    await orbit.dispose();
  }
});

test('stretches an event from its top edge and drags a copy with ⌥', async (): Promise<void> => {
  test.setTimeout(60_000);
  const orbit: OrbitApp = await OrbitApp.launch(undefined, { TZ: 'UTC' });
  try {
    await openCalendar(orbit);
    const tuesday: number = mondayOf(Date.now()) + day;
    await importEvents(orbit, [
      event(
        'review@e2e',
        'Review',
        `DTSTART:${compact(tuesday + 10 * 3_600_000)}`,
        `DTEND:${compact(tuesday + 11 * 3_600_000)}`,
      ),
    ]);
    await expect(blocks(orbit, 'Review')).toHaveCount(1);
    await showHour(orbit, 8);

    // Its top edge, from 10:00 up to 09:00.
    const top: readonly [number, number] = await pointOf(orbit, dayKey(tuesday), 10);
    await drag(orbit.window, [top[0], top[1] + 2], await pointOf(orbit, dayKey(tuesday), 9));
    await expect(blocks(orbit, 'Review')).toHaveAttribute('style', startsAt(9));

    // With ⌥ held, a copy goes to Thursday and the original stays.
    await orbit.window.keyboard.down('Alt');
    await drag(
      orbit.window,
      await pointOf(orbit, dayKey(tuesday), 9.75),
      await pointOf(orbit, dayKey(tuesday + 2 * day), 9.75),
    );
    await orbit.window.keyboard.up('Alt');
    await expect(inColumn(orbit, dayKey(tuesday + 2 * day), 'Review')).toHaveCount(1);
    await expect(inColumn(orbit, dayKey(tuesday), 'Review')).toHaveCount(1);
  } finally {
    await orbit.dispose();
  }
});

test('drags in the month view and along the all-day row, where long events are one bar', async (): Promise<void> => {
  test.setTimeout(60_000);
  const orbit: OrbitApp = await OrbitApp.launch(undefined, { TZ: 'UTC' });
  try {
    await openCalendar(orbit);
    const monday: number = mondayOf(Date.now());
    await importEvents(orbit, [
      event(
        'trip@e2e',
        'Trip',
        `DTSTART;VALUE=DATE:${compact(monday).slice(0, 8)}`,
        `DTEND;VALUE=DATE:${compact(monday + 2 * day).slice(0, 8)}`,
      ),
      event(
        'dentist@e2e',
        'Dentist',
        `DTSTART:${compact(monday + 3 * day + 15 * 3_600_000)}`,
        `DTEND:${compact(monday + 3 * day + 16 * 3_600_000)}`,
      ),
    ]);

    // The week's all-day row: one bar over Monday and Tuesday; its end dragged to Wednesday.
    const bar: Locator = orbit.window.locator('.grid-chip').filter({ hasText: 'Trip' });
    await expect(bar).toHaveCount(1);
    await expect(bar).toHaveCSS('grid-column-start', '1');
    const end: { x: number; y: number; width: number; height: number } | null = await bar
      .locator('[data-stretch="end"]')
      .boundingBox();
    const wednesday: { x: number; y: number; width: number; height: number } | null = await orbit.window
      .getByTestId(`all-day-${dayKey(monday + 2 * day)}`)
      .boundingBox();
    if (end === null || wednesday === null) {
      throw new Error('The all-day row is not on screen.');
    }
    await drag(
      orbit.window,
      [end.x + end.width / 2, end.y + end.height / 2],
      [wednesday.x + wednesday.width / 2, end.y + end.height / 2],
    );
    await expect(bar).toHaveCSS('grid-column-end', 'span 3');

    // The month view: the trip is one bar too, and the dentist moves from Thursday to Friday.
    await orbit.window.keyboard.press('m');
    await expect(orbit.window.locator('.month-bar').filter({ hasText: 'Trip' })).toHaveCount(1);
    const chip: Locator = orbit.window.locator('.month-chip').filter({ hasText: 'Dentist' });
    const from: { x: number; y: number; width: number; height: number } | null = await chip.boundingBox();
    const friday: { x: number; y: number; width: number; height: number } | null = await orbit.window
      .getByTestId(`month-day-${dayKey(monday + 4 * day)}`)
      .boundingBox();
    if (from === null || friday === null) {
      throw new Error('The month is not on screen.');
    }
    await drag(
      orbit.window,
      [from.x + from.width / 2, from.y + from.height / 2],
      [friday.x + friday.width / 2, friday.y + friday.height / 2],
    );
    await expect(
      orbit.window.getByTestId(`month-day-${dayKey(monday + 4 * day)}`).locator('.month-chip'),
    ).toContainText('Dentist');
    await expect(orbit.window.getByTestId(`month-day-${dayKey(monday + 3 * day)}`).locator('.month-chip')).toHaveCount(
      0,
    );
  } finally {
    await orbit.dispose();
  }
});

test('duplicates from the right-click menu, deletes with the Delete key, and undoes it', async (): Promise<void> => {
  test.setTimeout(60_000);
  const orbit: OrbitApp = await OrbitApp.launch(undefined, { TZ: 'UTC' });
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await openCalendar(orbit);
    const tuesday: number = mondayOf(Date.now()) + day;
    await importEvents(orbit, [
      event(
        'standup@e2e',
        'Planning',
        `DTSTART:${compact(tuesday + 11 * 3_600_000)}`,
        `DTEND:${compact(tuesday + 12 * 3_600_000)}`,
      ),
    ]);
    await expect(blocks(orbit, 'Planning')).toHaveCount(1);
    await showHour(orbit, 10);

    await blocks(orbit, 'Planning').click({ button: 'right' });
    await chooseMenuItem(await ui.interactivePopup(), 'duplicate');
    await expect(blocks(orbit, 'Planning')).toHaveCount(2);

    // The keyboard on one of them: Delete deletes it, and ⌘Z brings it back.
    await blocks(orbit, 'Planning').first().focus();
    await orbit.window.keyboard.press('Delete');
    await expect(blocks(orbit, 'Planning')).toHaveCount(1);
    await orbit.window.keyboard.press('ControlOrMeta+z');
    await expect(blocks(orbit, 'Planning')).toHaveCount(2);

    // The arrows step from one to the other, and Return opens it.
    await blocks(orbit, 'Planning').first().focus();
    await orbit.window.keyboard.press('ArrowRight');
    await expect(blocks(orbit, 'Planning').last()).toBeFocused();
    await orbit.window.keyboard.press('Enter');
    await expect(orbit.window.getByTestId('event-dialog').getByLabel('Title')).toHaveValue('Planning');
    expect(orbit.problems.seen).toEqual([]);
  } finally {
    await orbit.dispose();
  }
});

test('undoing a move puts the event back in the iCloud account too', async (): Promise<void> => {
  test.setTimeout(90_000);
  const email: string = 'ada@icloud.example';
  const password: string = 'abcd-efgh-ijkl-mnop';
  const iCloud: FakeCalDavServer = await FakeCalDavServer.start(email, password, 'Family dinner');
  const orbit: OrbitApp = await OrbitApp.launch(undefined, { TZ: 'UTC', ORBIT_ICLOUD_CALDAV_URL: iCloud.url });
  try {
    await chooseFromSidebarMenu(orbit.window, 'part-settings');
    await orbit.window.getByRole('tab', { name: 'Accounts' }).click();
    await orbit.window.getByTestId('add-icloud').click();
    const dialog: Locator = orbit.window.getByTestId('icloud-dialog');
    await dialog.getByLabel('Apple Account email').fill(email);
    await dialog.getByLabel('App-specific password').fill(password);
    await dialog.getByTestId('icloud-connect').click();
    await expect(dialog).toBeHidden();
    await closeSettings(orbit.window);

    await openCalendar(orbit);
    // The dinner is tomorrow from 12:00 to 13:00 UTC: next week's, when today is Sunday.
    const tomorrow: number = Date.now() + day;
    if (mondayOf(tomorrow) !== mondayOf(Date.now())) {
      await orbit.window.getByTestId('next').click();
    }
    await expect(blocks(orbit, 'Family dinner')).toHaveCount(1, { timeout: 15_000 });
    await showHour(orbit, 11);
    await drag(
      orbit.window,
      await pointOf(orbit, dayKey(tomorrow), 12.25),
      await pointOf(orbit, dayKey(tomorrow), 14.25),
    );
    await expect(blocks(orbit, 'Family dinner')).toHaveAttribute('style', startsAt(14));
    await expect
      .poll((): string => iCloud.written.at(-1) ?? '', { timeout: 20_000 })
      .toMatch(/DTSTART[^:\r\n]*:\d{8}T140000/);

    await orbit.window.keyboard.press('ControlOrMeta+z');
    await expect(blocks(orbit, 'Family dinner')).toHaveAttribute('style', startsAt(12));
    await expect
      .poll((): string => iCloud.written.at(-1) ?? '', { timeout: 20_000 })
      .toMatch(/DTSTART[^:\r\n]*:\d{8}T120000/);
  } finally {
    await orbit.dispose();
    await iCloud.stop();
  }
});

test('adds an event typed into quick add, read as the to-dos read theirs', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch(undefined, { TZ: 'UTC' });
  try {
    await openCalendar(orbit);
    const field: Locator = orbit.window.getByTestId('calendar-quick-add').locator('input');
    await field.fill('Lunch with Sam tomorrow 1pm');
    await field.press('Enter');
    // It shows the day it went to, at one o'clock.
    const tomorrow: number = Date.now() + day;
    await expect(inColumn(orbit, dayKey(tomorrow), 'Lunch with Sam')).toHaveAttribute('style', startsAt(13));

    await orbit.window.getByTestId('time-grid').click({ position: { x: 5, y: 5 } });
    await orbit.window.keyboard.press('ControlOrMeta+z');
    await expect(blocks(orbit, 'Lunch with Sam')).toHaveCount(0);
  } finally {
    await orbit.dispose();
  }
});
