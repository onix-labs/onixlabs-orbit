import type { CivilDate } from './civil-date';
import { instantFromZoned } from './instant-from-zoned';

/**
 * The instant a day starts in a time zone: midnight, or in zones whose clocks change at midnight,
 * the first moment of the day that exists. Days are 23 or 25 hours long when the clocks change, so
 * day boundaries are always found this way rather than by adding 24 hours.
 * @param date The date.
 * @param timeZone An IANA time zone.
 * @returns Returns milliseconds since the epoch.
 */
export function startOfDay(date: CivilDate, timeZone: string): number {
  return instantFromZoned({ ...date, hour: 0, minute: 0, second: 0 }, timeZone);
}
