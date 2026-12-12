import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';

/**
 * What names an occurrence on screen: its event and its start. The views put it on each of the
 * occurrence's elements (`data-occurrence`), so the page can tell which event a key was pressed on.
 * @param occurrence The occurrence.
 * @returns Returns the key.
 */
export function occurrenceKey(occurrence: CalendarOccurrence): string {
  return `${occurrence.eventId}|${occurrence.start}`;
}
