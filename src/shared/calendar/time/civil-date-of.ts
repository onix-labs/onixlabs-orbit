import type { CivilDate } from './civil-date';
import type { CivilDateTime } from './civil-date-time';
import { zonedParts } from './zoned-parts';

/**
 * The date on the wall calendar in a time zone at an instant.
 * @param instant Milliseconds since the epoch.
 * @param timeZone An IANA time zone.
 * @returns Returns the date.
 */
export function civilDateOf(instant: number, timeZone: string): CivilDate {
  const parts: CivilDateTime = zonedParts(instant, timeZone);
  return { year: parts.year, month: parts.month, day: parts.day };
}
