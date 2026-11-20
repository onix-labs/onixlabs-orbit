import type { CivilDateTime } from '@shared/calendar/time/civil-date-time';
import { zonedParts } from '@shared/calendar/time/zoned-parts';

/**
 * Minutes after midnight on the wall clock of a zone at an instant.
 * @param instant Milliseconds since the epoch.
 * @param timeZone The zone.
 * @returns Returns 0 to 1439.
 */
export function wallMinute(instant: number, timeZone: string): number {
  const parts: CivilDateTime = zonedParts(instant, timeZone);
  return parts.hour * 60 + parts.minute;
}
