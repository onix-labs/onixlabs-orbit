import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { formatCivilDate } from '@shared/calendar/time/format-civil-date';

import { occurrencesOnDay } from '../layout/occurrences-on-day';
import type { EventTimes } from './event-times';

/**
 * The days (as `YYYY-MM-DD`) an occurrence would cover at other times, among the days shown: where
 * a drag would put it.
 * @param occurrence The occurrence.
 * @param times Its new times.
 * @param days The days shown.
 * @param timeZone The user's zone.
 * @returns Returns the days covered.
 */
export function coveredDayKeys(
  occurrence: CalendarOccurrence,
  times: EventTimes,
  days: ReadonlyArray<CivilDate>,
  timeZone: string,
): ReadonlySet<string> {
  const moved: CalendarOccurrence = { ...occurrence, ...times };
  return new Set<string>(
    days
      .filter((date: CivilDate): boolean => occurrencesOnDay([moved], date, timeZone).length > 0)
      .map((date: CivilDate): string => formatCivilDate(date)),
  );
}
