import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { expect, type Locator, test } from '@playwright/test';

import { OrbitApp } from './orbit-app';

// Everyday calendar work in Orbit's own calendar: making an event in the week, changing it, making
// it repeat, deleting it, the other views, and importing an .ics file.

async function openCalendar(orbit: OrbitApp): Promise<void> {
  await orbit.window.getByTestId('part-calendar').click();
  await expect(orbit.window.getByTestId('time-grid')).toBeVisible();
}

function dayKey(date: Date): string {
  const month: string = String(date.getMonth() + 1).padStart(2, '0');
  const day: string = String(date.getDate()).padStart(2, '0');
  return `${String(date.getFullYear())}-${month}-${day}`;
}

function events(orbit: OrbitApp, title: string): Locator {
  return orbit.window.getByTestId('time-grid').locator('.grid-event').filter({ hasText: title });
}

test('makes an event in the week, changes it, repeats it weekly and deletes the series', async (): Promise<void> => {
  test.setTimeout(60_000);
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openCalendar(orbit);
    // Drag down today's column from about 10:00 to 11:30.
    const column: Locator = orbit.window.getByTestId(`column-${dayKey(new Date())}`);
    await column.scrollIntoViewIfNeeded();
    const box: { x: number; y: number; width: number; height: number } | null = await column.boundingBox();
    if (box === null) {
      throw new Error('Today’s column is not on screen.');
    }
    // The part's view transition takes pointer events until it ends (they land on <html>).
    await expect
      .poll(async (): Promise<number> =>
        orbit.window.evaluate(
          (): number => document.getAnimations().filter((a: Animation): boolean => a.playState === 'running').length,
        ),
      )
      .toBe(0);
    const hour: number = box.height / 24;
    await orbit.window.mouse.move(box.x + box.width / 2, box.y + hour * 10 + 2);
    await orbit.window.mouse.down();
    await orbit.window.mouse.move(box.x + box.width / 2, box.y + hour * 11, { steps: 4 });
    await orbit.window.mouse.move(box.x + box.width / 2, box.y + hour * 11.5, { steps: 4 });
    await orbit.window.mouse.up();

    const dialog: Locator = orbit.window.getByTestId('event-dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByTestId('event-start-time').locator('input')).toHaveValue('10:00');
    await expect(dialog.getByTestId('event-end-time').locator('input')).toHaveValue('11:30');
    await dialog.getByLabel('Title').fill('Gym');
    await dialog.getByTestId('event-save').click();
    await expect(dialog).toHaveCount(0);
    await expect(events(orbit, 'Gym')).toHaveCount(1);

    // Change it, and make it repeat every week.
    await events(orbit, 'Gym').click();
    await expect(dialog.getByLabel('Title')).toHaveValue('Gym');
    await dialog.getByLabel('Title').fill('Gym session');
    await dialog.getByTestId('event-repeat').locator('select').selectOption('weekly');
    await dialog.getByTestId('event-save').click();
    await expect(dialog).toHaveCount(0);
    await expect(events(orbit, 'Gym session')).toHaveCount(1);

    // Next week has it too, and so do the month and the agenda.
    await orbit.window.getByTestId('next').click();
    await expect(events(orbit, 'Gym session')).toHaveCount(1);
    await orbit.window.getByTestId('today').click();
    await orbit.window.keyboard.press('m');
    await expect(orbit.window.getByTestId('month-grid').getByText('Gym session').first()).toBeVisible();
    await orbit.window.keyboard.press('a');
    // Thirty days ahead: four or five weeks, by whether today's has passed.
    await expect
      .poll(async (): Promise<number> => orbit.window.getByTestId('agenda').getByText('Gym session').count())
      .toBeGreaterThanOrEqual(4);

    // Deleting the whole series empties every week.
    await orbit.window.keyboard.press('w');
    await expect(events(orbit, 'Gym session')).toHaveCount(1);
    await events(orbit, 'Gym session').click();
    await dialog.getByTestId('segment-series').check({ force: true });
    await dialog.getByTestId('event-delete').click();
    await expect(dialog).toHaveCount(0);
    await expect(events(orbit, 'Gym session')).toHaveCount(0);
    await orbit.window.getByTestId('next').click();
    await expect(events(orbit, 'Gym session')).toHaveCount(0);
    expect(orbit.problems.seen).toEqual([]);
  } finally {
    await orbit.dispose();
  }
});

test('imports the events of an .ics file into Orbit’s own calendar', async (): Promise<void> => {
  const folder: string = await mkdtemp(join(tmpdir(), 'orbit-ics-'));
  const start: Date = new Date();
  start.setDate(start.getDate() + 2);
  const day: string = dayKey(start).replaceAll('-', '');
  const file: string = join(folder, 'dentist.ics');
  await writeFile(
    file,
    [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Orbit tests//EN',
      'BEGIN:VEVENT',
      'UID:dentist-e2e@orbit.example',
      `DTSTAMP:${day}T080000Z`,
      `DTSTART:${day}T090000Z`,
      `DTEND:${day}T093000Z`,
      'SUMMARY:Dentist appointment',
      'LOCATION:High Street',
      'END:VEVENT',
      'END:VCALENDAR',
      '',
    ].join('\r\n'),
  );
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openCalendar(orbit);
    await orbit.window.getByTestId('add-calendar').click();
    const dialog: Locator = orbit.window.getByTestId('add-calendar-dialog');
    await dialog.getByText('Import .ics').click();
    await dialog.getByTestId('import-file').setInputFiles(file);
    await expect(dialog).toContainText('dentist.ics');
    await dialog.locator('button[type="submit"]').click();
    await expect(dialog).toHaveCount(0);
    await orbit.window.keyboard.press('a');
    await expect(orbit.window.getByTestId('agenda')).toContainText('Dentist appointment');
  } finally {
    await orbit.dispose();
    await rm(folder, { recursive: true, force: true });
  }
});

test('makes a birthdays calendar from a contacts file, and a second file adds no copies', async (): Promise<void> => {
  const folder: string = await mkdtemp(join(tmpdir(), 'orbit-vcf-'));
  const soon: Date = new Date();
  soon.setDate(soon.getDate() + 2);
  const day: string = dayKey(soon).slice(5);
  const file: string = join(folder, 'people.vcf');
  await writeFile(
    file,
    `BEGIN:VCARD\r\nVERSION:3.0\r\nFN:Ada Lovelace\r\nBDAY;X-APPLE-OMIT-YEAR=1604:1604-${day}\r\nEND:VCARD\r\n`,
  );
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openCalendar(orbit);
    for (let time: number = 0; time < 2; time++) {
      await orbit.window.getByTestId('add-calendar').click();
      const dialog: Locator = orbit.window.getByTestId('add-calendar-dialog');
      await dialog.getByText('Birthdays', { exact: true }).click();
      await dialog.getByTestId('contacts-file').setInputFiles(file);
      await expect(dialog.getByTestId('birthdays-found')).toContainText('1 birthday');
      await orbit.window.screenshot({ path: 'test-results/dialog.png' });
      await dialog.locator('button[type="submit"]').click();
      await expect(dialog).toHaveCount(0);
      await expect(orbit.window.getByText('Added 1 birthday').first()).toBeVisible();
    }
    await orbit.window.keyboard.press('a');
    await expect(orbit.window.getByTestId('agenda').getByText('Ada Lovelace’s birthday')).toHaveCount(1);
    await orbit.window.screenshot({ path: 'test-results/birthdays.png' });
  } finally {
    await orbit.dispose();
    await rm(folder, { recursive: true, force: true });
  }
});

test('makes a custom repeat, then changes this and following occurrences only', async (): Promise<void> => {
  test.setTimeout(60_000);
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openCalendar(orbit);
    await orbit.window.getByTestId('new-event').click();
    const dialog: Locator = orbit.window.getByTestId('event-dialog');
    await expect(dialog).toBeVisible();
    await dialog.getByLabel('Title').fill('Swimming');
    await dialog.getByTestId('event-repeat').locator('select').selectOption('builder');
    await expect(dialog.getByTestId('repeat-builder')).toBeVisible();
    await dialog.getByTestId('repeat-frequency').locator('select').selectOption('DAILY');
    await dialog.getByTestId('repeat-interval').locator('input').fill('2');
    await dialog.getByTestId('repeat-end').locator('select').selectOption('after');
    await dialog.getByLabel('Times').fill('4');
    await expect(dialog.getByTestId('repeat-sentence')).toHaveText('Every 2 days, 4 times');
    await dialog.getByTestId('event-save').click();
    await expect(dialog).toHaveCount(0);

    await orbit.window.keyboard.press('a');
    const agenda: Locator = orbit.window.getByTestId('agenda');
    await expect(agenda.getByText('Swimming', { exact: true })).toHaveCount(4);

    // The third swim and the one after it change; the first two stay as they were.
    await agenda.getByText('Swimming', { exact: true }).nth(2).click();
    await dialog.getByTestId('segment-following').check({ force: true });
    await dialog.getByLabel('Title').fill('Swimming (new pool)');
    await dialog.getByTestId('event-save').click();
    await expect(dialog).toHaveCount(0);
    await expect(agenda.getByText('Swimming', { exact: true })).toHaveCount(2);
    await expect(agenda.getByText('Swimming (new pool)', { exact: true })).toHaveCount(2);

    // ⌘Z puts the series back whole, and ⇧⌘Z splits it again.
    await orbit.window.keyboard.press('ControlOrMeta+z');
    await expect(agenda.getByText('Swimming', { exact: true })).toHaveCount(4);
    await expect(agenda.getByText('Swimming (new pool)', { exact: true })).toHaveCount(0);
    await orbit.window.keyboard.press('ControlOrMeta+Shift+z');
    await expect(agenda.getByText('Swimming (new pool)', { exact: true })).toHaveCount(2);
    await orbit.window.keyboard.press('ControlOrMeta+z');
    await expect(agenda.getByText('Swimming', { exact: true })).toHaveCount(4);

    // Deleting one swim, then all of them, is taken back the same way.
    await agenda.getByText('Swimming', { exact: true }).nth(1).click();
    await dialog.getByTestId('segment-occurrence').check({ force: true });
    await dialog.getByTestId('event-delete').click();
    await expect(dialog).toHaveCount(0);
    await expect(agenda.getByText('Swimming', { exact: true })).toHaveCount(3);
    await orbit.window.keyboard.press('ControlOrMeta+z');
    await expect(agenda.getByText('Swimming', { exact: true })).toHaveCount(4);

    await agenda.getByText('Swimming', { exact: true }).first().click();
    await dialog.getByTestId('segment-series').check({ force: true });
    await dialog.getByTestId('event-delete').click();
    await expect(dialog).toHaveCount(0);
    await expect(agenda.getByText('Swimming', { exact: true })).toHaveCount(0);
    await orbit.window.keyboard.press('ControlOrMeta+z');
    await expect(agenda.getByText('Swimming', { exact: true })).toHaveCount(4);
    expect(orbit.problems.seen).toEqual([]);
  } finally {
    await orbit.dispose();
  }
});
