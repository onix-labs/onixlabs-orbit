import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import { EditScope } from '@shared/calendar/models/edit-scope';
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
});
