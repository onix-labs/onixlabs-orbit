import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import { eventTimeRange } from '@shared/calendar/recurrence/event-time-range';
import { addDays } from '@shared/calendar/time/add-days';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { startOfDay } from '@shared/calendar/time/start-of-day';

/**
 * The occurrences that touch a day in the user's zone (all-day ones by date). A zero-length event
 * counts on the day it happens.
 * @param occurrences The occurrences.
 * @param day The day.
 * @param timeZone The user's zone.
 * @returns Returns the occurrences, all-day first, then by start.
 */
export function occurrencesOnDay(
  occurrences: ReadonlyArray<CalendarOccurrence>,
  day: CivilDate,
  timeZone: string,
): ReadonlyArray<CalendarOccurrence> {
  const dayStart: number = startOfDay(day, timeZone);
  const dayEnd: number = startOfDay(addDays(day, 1), timeZone);
  return occurrences
    .filter((occurrence: CalendarOccurrence): boolean => {
      const start: number = eventTimeRange(occurrence.start, timeZone);
      const end: number = eventTimeRange(occurrence.end, timeZone);
      return start < dayEnd && (end > dayStart || (end === start && start >= dayStart));
    })
    .sort(
      (left: CalendarOccurrence, right: CalendarOccurrence): number =>
        Number(right.isAllDay) - Number(left.isAllDay) ||
        eventTimeRange(left.start, timeZone) - eventTimeRange(right.start, timeZone),
    );
}
