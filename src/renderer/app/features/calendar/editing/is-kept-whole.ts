import type { CalendarEvent } from '@shared/calendar/models/calendar-event';

/**
 * Whether an event is part of a series Orbit keeps whole (its own calendars and CalDAV ones, where
 * Orbit expands the series itself), so that any change to it can be undone by putting the series
 * back as it was. An occurrence Outlook or Google expanded is not, nor someone else's meeting.
 * @param event The event.
 * @returns Returns `true` when the series can be kept and put back.
 */
export function isKeptWhole(event: CalendarEvent): boolean {
  return (
    !event.isSeriesInstance &&
    !event.isInvitation &&
    (event.recurrence !== undefined || event.recurrenceId !== undefined)
  );
}
