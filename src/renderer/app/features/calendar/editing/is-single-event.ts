import type { CalendarEvent } from '@shared/calendar/models/calendar-event';

/**
 * Whether an event stands alone: not a series, nor one date of one. Only such an event can be put
 * back by making it again once deleted.
 * @param event The event.
 * @returns Returns `true` when it stands alone.
 */
export function isSingleEvent(event: CalendarEvent): boolean {
  return event.recurrence === undefined && event.recurrenceId === undefined && !event.isSeriesInstance;
}
