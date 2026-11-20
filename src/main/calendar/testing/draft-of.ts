import type { CalendarId } from '@shared/calendar/models/calendar-id';
import type { EventDraft } from '@shared/calendar/models/event-draft';

/**
 * A draft for tests, with sensible defaults.
 * @param calendarId The calendar.
 * @param changes What the test sets.
 * @returns Returns the draft.
 */
export function draftOf(calendarId: CalendarId, changes: Partial<EventDraft> = {}): EventDraft {
  return {
    calendarId,
    title: 'Dentist',
    location: '',
    notes: '',
    onlineMeetingUrl: '',
    isAllDay: false,
    start: '2026-11-24T10:00:00.000Z',
    end: '2026-11-24T11:00:00.000Z',
    timeZone: 'Europe/London',
    attendees: [],
    reminderMinutes: 15,
    ...changes,
  };
}
