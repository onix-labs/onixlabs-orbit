import { CalendarColor } from '@shared/calendar/models/calendar-color';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import { isCalendarEventId } from '@shared/calendar/models/is-calendar-event-id';
import { isCalendarId } from '@shared/calendar/models/is-calendar-id';
import { ResponseStatus } from '@shared/calendar/models/response-status';

/**
 * An occurrence for tests: an hour's lunch on 11 December 2026 in a calendar of Orbit's own,
 * changed by what is given.
 * @param overrides What differs.
 * @returns Returns the occurrence.
 */
export function sampleOccurrence(overrides: Partial<CalendarOccurrence> = {}): CalendarOccurrence {
  const eventId: string = 'event-1';
  const calendarId: string = 'calendar-home';
  if (!isCalendarEventId(eventId) || !isCalendarId(calendarId)) {
    throw new Error('Bad ids.');
  }
  return {
    eventId,
    calendarId,
    uid: 'lunch@test',
    title: 'Lunch',
    location: '',
    onlineMeetingUrl: '',
    isAllDay: false,
    start: '2026-12-11T12:00:00.000Z',
    end: '2026-12-11T13:00:00.000Z',
    timeZone: 'UTC',
    isRecurring: false,
    isInvitation: false,
    myResponse: ResponseStatus.None,
    hasAttendees: false,
    color: CalendarColor.Blue,
    isReadOnly: false,
    ...overrides,
  };
}
