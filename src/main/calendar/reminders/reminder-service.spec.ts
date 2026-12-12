import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import { EditScope } from '@shared/calendar/models/edit-scope';
import { ReminderState } from '@shared/calendar/models/reminder-state';
import { calendarDismissReminderContract } from '@shared/ipc/contracts/calendar-dismiss-reminder-contract';
import { beforeEach, describe, expect, it } from 'vitest';

import type { CalendarRecord } from '../storage/calendar-record';
import { CalendarTestBed } from '../testing/calendar-test-bed';
import { draftOf } from '../testing/draft-of';
import { ManualScheduler } from '../testing/manual-scheduler';
import { quietLogger } from '../testing/quiet-logger';
import { RecordingNotifier } from '../testing/recording-notifier';
import { ReminderService } from './reminder-service';

describe('ReminderService', (): void => {
  let bed: CalendarTestBed;
  let notifier: RecordingNotifier;
  let reminders: ReminderService;

  beforeEach(async (): Promise<void> => {
    bed = await new CalendarTestBed().start();
    const local: CalendarRecord = await bed.service.ensureLocalCalendar();
    await bed.service.saveEvent({
      scope: EditScope.Series,
      draft: draftOf(local.id, {
        title: 'Call with Sam',
        start: '2026-11-20T10:00:00.000Z',
        end: '2026-11-20T10:30:00.000Z',
        reminderMinutes: 15,
      }),
    });
    notifier = new RecordingNotifier();
    reminders = new ReminderService({
      occurrences: async (start: number, end: number): Promise<ReadonlyArray<CalendarOccurrence>> =>
        bed.service.listOccurrences(start, end, true),
      viewTimeZone: (): string => 'Europe/London',
      notices: bed.notices,
      notifier,
      clock: bed.clock,
      scheduler: new ManualScheduler(),
      logger: quietLogger(),
      post: (event: (typeof bed.posted)[number]): void => {
        bed.posted.push(event);
      },
    });
  });

  it('reminds once at the chosen time, even after a restart', async (): Promise<void> => {
    bed.clock.time = Date.parse('2026-11-20T09:44:00Z');
    await reminders.check();
    expect(notifier.shown).toEqual([]);
    bed.clock.time = Date.parse('2026-11-20T09:45:10Z');
    await reminders.check();
    await reminders.check();
    expect(notifier.shown).toMatchObject([{ title: 'Call with Sam', minutesUntil: 15 }]);
    reminders.invalidate();
    await reminders.check();
    expect(notifier.shown).toHaveLength(1);
  });

  it('reminds again after a snooze', async (): Promise<void> => {
    bed.clock.time = Date.parse('2026-11-20T09:45:00Z');
    await reminders.check();
    notifier.snoozeLast(5);
    await Promise.resolve();
    await Promise.resolve();
    bed.clock.time = Date.parse('2026-11-20T09:49:00Z');
    await reminders.check();
    expect(notifier.shown).toHaveLength(1);
    bed.clock.time = Date.parse('2026-11-20T09:50:30Z');
    await reminders.check();
    expect(notifier.shown).toHaveLength(2);
  });

  it('tells agents a meeting is starting soon', async (): Promise<void> => {
    bed.clock.time = Date.parse('2026-11-20T09:52:00Z');
    await reminders.check();
    await reminders.check();
    expect(bed.posted).toMatchObject([
      { kind: 'calendar.event-starting-soon', summary: 'Call with Sam starts in 8 minutes' },
    ]);
  });

  it('does not remind about events long past', async (): Promise<void> => {
    bed.clock.time = Date.parse('2026-11-20T11:00:00Z');
    await reminders.check();
    expect(notifier.shown).toEqual([]);
  });

  it('brings a reminder snoozed for an hour back an hour later, after its event began', async (): Promise<void> => {
    bed.clock.time = Date.parse('2026-11-20T09:45:00Z');
    await reminders.check();
    notifier.snoozeLast(60);
    await Promise.resolve();
    await Promise.resolve();

    bed.clock.time = Date.parse('2026-11-20T10:44:00Z');
    await reminders.check();
    expect(notifier.shown).toHaveLength(1);
    bed.clock.time = Date.parse('2026-11-20T10:45:10Z');
    await reminders.check();

    expect(notifier.shown).toHaveLength(2);
    expect(notifier.shown[1]).toMatchObject({ title: 'Call with Sam', minutesUntil: -45 });
  });

  it('says what was missed while the computer slept, once', async (): Promise<void> => {
    bed.clock.time = Date.parse('2026-11-20T10:20:00Z');

    await reminders.check();
    await reminders.check();

    expect(notifier.shown).toEqual([]);
    expect(notifier.missed).toEqual([[expect.objectContaining({ title: 'Call with Sam', minutesUntil: -20 })]]);
    expect(await reminders.list()).toMatchObject([{ title: 'Call with Sam', state: ReminderState.Missed }]);
  });

  it('forgets reminders missed more than half a day ago', async (): Promise<void> => {
    bed.clock.time = Date.parse('2026-11-21T00:00:00Z');
    await reminders.check();
    expect(notifier.missed).toEqual([]);
  });

  it('lists what is due and snoozed until dismissed', async (): Promise<void> => {
    bed.clock.time = Date.parse('2026-11-20T09:45:00Z');
    await reminders.check();
    const [due] = await reminders.list();
    expect(due).toMatchObject({ state: ReminderState.Due, title: 'Call with Sam', start: '2026-11-20T10:00:00.000Z' });

    await reminders.snooze(due?.key ?? '', 10);
    expect(await reminders.list()).toMatchObject([
      { state: ReminderState.Snoozed, snoozedUntil: '2026-11-20T09:55:00.000Z' },
    ]);

    await reminders.dismiss(due?.key ?? '');
    expect(await reminders.list()).toEqual([]);
  });

  describe('with several reminders', (): void => {
    beforeEach(async (): Promise<void> => {
      const local: CalendarRecord = await bed.service.ensureLocalCalendar();
      await bed.service.saveEvent({
        scope: EditScope.Series,
        draft: draftOf(local.id, {
          title: 'Flight to Lisbon',
          start: '2026-11-22T10:00:00.000Z',
          end: '2026-11-22T12:00:00.000Z',
          reminderMinutes: 1440,
          moreReminderMinutes: [10],
        }),
      });
    });

    it('reminds a day before and again ten minutes before', async (): Promise<void> => {
      bed.clock.time = Date.parse('2026-11-21T10:00:10Z');
      await reminders.check();
      expect(notifier.shown).toMatchObject([{ title: 'Flight to Lisbon', minutesUntil: 1440 }]);

      bed.clock.time = Date.parse('2026-11-22T09:50:10Z');
      await reminders.check();
      expect(notifier.shown).toHaveLength(2);
      expect(notifier.shown[1]).toMatchObject({ title: 'Flight to Lisbon', minutesUntil: 10 });
      expect(await reminders.list()).toMatchObject([{ title: 'Flight to Lisbon', state: ReminderState.Due }]);
    });

    it('shows one notification when both come due at once', async (): Promise<void> => {
      bed.clock.time = Date.parse('2026-11-22T09:55:00Z');
      await reminders.check();
      expect(notifier.shown).toMatchObject([{ title: 'Flight to Lisbon', minutesUntil: 5 }]);
    });

    it('dismisses the earlier one with the later, and still brings the later one', async (): Promise<void> => {
      bed.clock.time = Date.parse('2026-11-21T10:00:10Z');
      await reminders.check();
      const [dayBefore] = await reminders.list();
      await reminders.dismiss(dayBefore?.key ?? '');
      expect(await reminders.list()).toEqual([]);

      bed.clock.time = Date.parse('2026-11-22T09:50:10Z');
      await reminders.check();
      const [tenMinutes] = await reminders.list();
      expect(tenMinutes).toMatchObject({ state: ReminderState.Due });
      await reminders.dismiss(tenMinutes?.key ?? '');
      expect(await reminders.list()).toEqual([]);
    });

    it('lists both missed while away as one', async (): Promise<void> => {
      bed.clock.time = Date.parse('2026-11-22T10:20:00Z');
      await reminders.check();
      expect(notifier.missed).toEqual([[expect.objectContaining({ title: 'Flight to Lisbon' })]]);
      expect(await reminders.list()).toMatchObject([{ title: 'Flight to Lisbon', state: ReminderState.Missed }]);
    });
  });

  it('only lets a window name a reminder by its key', (): void => {
    expect(calendarDismissReminderContract.request.safeParse({ reminderKey: 'k' }).success).toBe(true);
    expect(calendarDismissReminderContract.request.safeParse({ reminderKey: '' }).success).toBe(false);
    expect(calendarDismissReminderContract.request.safeParse({ reminderKey: 'k', sql: 'x' }).success).toBe(false);
    expect(calendarDismissReminderContract.request.safeParse({ reminderKey: 'k'.repeat(5000) }).success).toBe(false);
  });
});
