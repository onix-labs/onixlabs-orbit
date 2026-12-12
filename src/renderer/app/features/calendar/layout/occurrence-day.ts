import type { CivilDate } from '@shared/calendar/time/civil-date';
import { civilDateOf } from '@shared/calendar/time/civil-date-of';
import { parseCivilDate } from '@shared/calendar/time/parse-civil-date';
import { parseInstant } from '@shared/calendar/time/parse-instant';

/**
 * The day an event time falls on for the user: the date itself for an all-day event, or the
 * day in the user's zone when it starts.
 * @param start The occurrence's start (an ISO instant, or `YYYY-MM-DD`).
 * @param timeZone The user's zone.
 * @returns Returns the day.
 */
export function occurrenceDay(start: string, timeZone: string): CivilDate {
  const instant: number | undefined = parseInstant(start);
  return instant === undefined
    ? (parseCivilDate(start) ?? civilDateOf(Date.parse(start), timeZone))
    : civilDateOf(instant, timeZone);
}
