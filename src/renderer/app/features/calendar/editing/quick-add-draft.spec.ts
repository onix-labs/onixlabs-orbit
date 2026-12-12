import type { EventDraft } from '@shared/calendar/models/event-draft';
import { isCalendarId } from '@shared/calendar/models/is-calendar-id';
import { RecurrenceFrequency } from '@shared/calendar/models/recurrence-frequency';
import { Weekday } from '@shared/calendar/time/weekday';
import { describe, expect, it } from 'vitest';

import type { QuickAddOptions } from './quick-add-options';
import { quickAddDraft } from './quick-add-draft';

// Saturday 12 December 2026, 10:20 on the computer's clock; the calendar shown in UTC.
const now: Date = new Date(2026, 11, 12, 10, 20);

function options(): QuickAddOptions {
  const calendarId: string = 'calendar-home';
  if (!isCalendarId(calendarId)) {
    throw new Error('Bad id.');
  }
  return { now, calendarId, timeZone: 'UTC', weekStart: Weekday.Monday, reminderMinutes: 10 };
}

describe('quickAddDraft', (): void => {
  it('reads a day and a time as an hour’s event, the rest as the title', (): void => {
    const draft: EventDraft | undefined = quickAddDraft('Lunch with Sam Friday 1pm', options());

    expect(draft).toMatchObject({
      title: 'Lunch with Sam',
      isAllDay: false,
      start: '2026-12-18T13:00:00.000Z',
      end: '2026-12-18T14:00:00.000Z',
      reminderMinutes: 10,
      attendees: [],
    });
  });

  it('reads a day alone as an all-day event', (): void => {
    expect(quickAddDraft('Sam’s birthday 25/12', options())).toMatchObject({
      title: 'Sam’s birthday',
      isAllDay: true,
      start: '2026-12-25',
      end: '2026-12-26',
    });
  });

  it('reads a repeat as the event’s repeat', (): void => {
    const draft: EventDraft | undefined = quickAddDraft('Gym every monday 7am', options());

    expect(draft?.title).toBe('Gym');
    expect(draft?.start).toBe('2026-12-14T07:00:00.000Z');
    expect(draft?.recurrence).toMatchObject({
      frequency: RecurrenceFrequency.Weekly,
      interval: 1,
      byDay: [{ weekday: Weekday.Monday }],
    });
  });

  it('puts a line with no day or time at the next hour today', (): void => {
    const draft: EventDraft | undefined = quickAddDraft('Call the bank', options());

    expect(draft?.start).toBe(new Date(Date.UTC(2026, 11, 12, now.getUTCHours() + 1)).toISOString());
  });

  it('makes nothing of an empty line', (): void => {
    expect(quickAddDraft('   ', options())).toBeUndefined();
  });
});
