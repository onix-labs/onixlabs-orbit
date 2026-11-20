import { describe, expect, it } from 'vitest';

import type { CalendarEvent } from '../models/calendar-event';
import type { CalendarEventId } from '../models/calendar-event-id';
import type { CalendarId } from '../models/calendar-id';
import { isCalendarEventId } from '../models/is-calendar-event-id';
import { isCalendarId } from '../models/is-calendar-id';
import { RecurrenceFrequency } from '../models/recurrence-frequency';
import { ResponseStatus } from '../models/response-status';
import { Weekday } from '../time/weekday';
import { expandEvents } from './expand-events';
import type { ExpandedOccurrence } from './expanded-occurrence';

function eventId(value: string): CalendarEventId {
  if (!isCalendarEventId(value)) {
    throw new Error('Not an event id.');
  }
  return value;
}

function calendarId(value: string): CalendarId {
  if (!isCalendarId(value)) {
    throw new Error('Not a calendar id.');
  }
  return value;
}

function event(overrides: Partial<CalendarEvent>): CalendarEvent {
  return {
    id: eventId('event-1'),
    calendarId: calendarId('calendar-1'),
    uid: 'series',
    title: 'Standup',
    location: '',
    notes: '',
    onlineMeetingUrl: '',
    isAllDay: false,
    start: '2026-11-16T09:30:00.000Z',
    end: '2026-11-16T09:45:00.000Z',
    timeZone: 'Europe/London',
    exceptionDates: [],
    isSeriesInstance: false,
    attendees: [],
    myResponse: ResponseStatus.None,
    isInvitation: false,
    isReadOnly: false,
    updatedAt: '2026-11-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('expandEvents', (): void => {
  it('puts a changed occurrence in place of the one it replaces', (): void => {
    const master: CalendarEvent = event({
      recurrence: {
        frequency: RecurrenceFrequency.Daily,
        interval: 1,
        byDay: [],
        byMonthDay: [],
        byMonth: [],
        bySetPosition: [],
        weekStart: Weekday.Monday,
        count: 3,
      },
    });
    const moved: CalendarEvent = event({
      id: eventId('event-2'),
      title: 'Standup (late)',
      recurrenceId: '2026-11-17T09:30:00.000Z',
      start: '2026-11-17T11:00:00.000Z',
      end: '2026-11-17T11:15:00.000Z',
    });
    const occurrences: ReadonlyArray<ExpandedOccurrence> = expandEvents(
      [master, moved],
      Date.parse('2026-11-16T00:00:00Z'),
      Date.parse('2026-11-20T00:00:00Z'),
      'Europe/London',
    );
    expect(occurrences.map((item: ExpandedOccurrence): string => `${item.event.title} ${item.start}`)).toEqual([
      'Standup 2026-11-16T09:30:00.000Z',
      'Standup (late) 2026-11-17T11:00:00.000Z',
      'Standup 2026-11-18T09:30:00.000Z',
    ]);
  });

  it('places all-day events on the viewer calendar day', (): void => {
    const holiday: CalendarEvent = event({ isAllDay: true, start: '2026-12-25', end: '2026-12-26' });
    const tokyo: ReadonlyArray<ExpandedOccurrence> = expandEvents(
      [holiday],
      Date.parse('2026-12-24T15:00:00Z'),
      Date.parse('2026-12-25T15:00:00Z'),
      'Asia/Tokyo',
    );
    const londonDayBefore: ReadonlyArray<ExpandedOccurrence> = expandEvents(
      [holiday],
      Date.parse('2026-12-24T00:00:00Z'),
      Date.parse('2026-12-25T00:00:00Z'),
      'Europe/London',
    );
    expect(tokyo).toHaveLength(1);
    expect(londonDayBefore).toHaveLength(0);
  });

  it('repeats all-day events by date', (): void => {
    const birthday: CalendarEvent = event({
      isAllDay: true,
      start: '2020-03-02',
      end: '2020-03-03',
      recurrence: {
        frequency: RecurrenceFrequency.Yearly,
        interval: 1,
        byDay: [],
        byMonthDay: [],
        byMonth: [],
        bySetPosition: [],
        weekStart: Weekday.Monday,
      },
    });
    const found: ReadonlyArray<ExpandedOccurrence> = expandEvents(
      [birthday],
      Date.parse('2026-01-01T00:00:00Z'),
      Date.parse('2027-01-01T00:00:00Z'),
      'Europe/London',
    );
    expect(found.map((item: ExpandedOccurrence): string => `${item.start}/${item.end}`)).toEqual([
      '2026-03-02/2026-03-03',
    ]);
  });
});
