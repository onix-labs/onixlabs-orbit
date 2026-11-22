import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import type { UnsentVersion } from '@shared/calendar/models/unsent-version';

/**
 * The part of an event the user compares when a change did not reach the account.
 * @param event The event.
 * @returns Returns its title, times and place.
 */
export function unsentVersionOf(event: CalendarEvent): UnsentVersion {
  return {
    title: event.title,
    start: event.start,
    end: event.end,
    isAllDay: event.isAllDay,
    location: event.location,
  };
}
