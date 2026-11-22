import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import { eventTimeRange } from '@shared/calendar/recurrence/event-time-range';
import { expandEvents } from '@shared/calendar/recurrence/expand-events';

/**
 * How many occurrences a series has before one of them, deleted ones included (as COUNT counts
 * them), so a counted series split in two keeps its count across both.
 * @param series The series (its own row, with its rule).
 * @param occurrenceStart The occurrence.
 * @returns Returns the number.
 */
export function occurrencesBefore(series: CalendarEvent, occurrenceStart: string): number {
  const end: number = eventTimeRange(occurrenceStart, series.timeZone);
  const start: number = eventTimeRange(series.start, series.timeZone);
  return expandEvents([{ ...series, exceptionDates: [] }], start - 86_400_000, end, series.timeZone).filter(
    (occurrence: { readonly start: string }): boolean => eventTimeRange(occurrence.start, series.timeZone) < end,
  ).length;
}
