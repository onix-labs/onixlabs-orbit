import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import { eventTimeRange } from '@shared/calendar/recurrence/event-time-range';
import { addDays } from '@shared/calendar/time/add-days';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { civilDateOf } from '@shared/calendar/time/civil-date-of';
import { compareCivilDates } from '@shared/calendar/time/compare-civil-dates';
import { formatCivilDate } from '@shared/calendar/time/format-civil-date';

/**
 * How many occurrences touch each day of a span, in the user's zone, for marking busy days. An event
 * over several days counts on each; a zero-length one on the day it happens.
 * @param occurrences The occurrences.
 * @param first The span's first day.
 * @param last The span's last day.
 * @param timeZone The user's zone.
 * @returns Returns the count by day (`YYYY-MM-DD`); days with none are left out.
 */
export function busyDays(
  occurrences: ReadonlyArray<CalendarOccurrence>,
  first: CivilDate,
  last: CivilDate,
  timeZone: string,
): ReadonlyMap<string, number> {
  const counts: Map<string, number> = new Map<string, number>();
  for (const occurrence of occurrences) {
    const start: number = eventTimeRange(occurrence.start, timeZone);
    const end: number = eventTimeRange(occurrence.end, timeZone);
    if (Number.isNaN(start) || Number.isNaN(end)) {
      continue;
    }
    const startDay: CivilDate = civilDateOf(start, timeZone);
    const endDay: CivilDate = end > start ? civilDateOf(end - 1, timeZone) : startDay;
    let day: CivilDate = compareCivilDates(startDay, first) < 0 ? first : startDay;
    const stop: CivilDate = compareCivilDates(endDay, last) > 0 ? last : endDay;
    while (compareCivilDates(day, stop) <= 0) {
      const key: string = formatCivilDate(day);
      counts.set(key, (counts.get(key) ?? 0) + 1);
      day = addDays(day, 1);
    }
  }
  return counts;
}
