import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import { isCalendarEventId } from '@shared/calendar/models/is-calendar-event-id';
import { isCalendarId } from '@shared/calendar/models/is-calendar-id';
import { ResponseStatus } from '@shared/calendar/models/response-status';

/**
 * An event for tests: an hour's lunch on 11 December 2026 in a calendar of Orbit's own, standing
 * alone, changed by what is given.
 * @param overrides What differs.
 * @returns Returns the event.
 */
export function sampleEvent(overrides: Partial<CalendarEvent> = {}): CalendarEvent {
  const id: string = 'event-1';
  const calendarId: string = 'calendar-home';
  if (!isCalendarEventId(id) || !isCalendarId(calendarId)) {
    throw new Error('Bad ids.');
  }
  return {
    id,
    calendarId,
    uid: 'lunch@test',
    title: 'Lunch',
    location: '',
    notes: '',
    onlineMeetingUrl: '',
    isAllDay: false,
    start: '2026-12-11T12:00:00.000Z',
    end: '2026-12-11T13:00:00.000Z',
    timeZone: 'UTC',
    exceptionDates: [],
    isSeriesInstance: false,
    attendees: [],
    myResponse: ResponseStatus.None,
    isInvitation: false,
    isReadOnly: false,
    updatedAt: '2026-12-01T00:00:00.000Z',
    ...overrides,
  };
}
