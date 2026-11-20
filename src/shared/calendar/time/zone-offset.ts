import type { CivilDateTime } from './civil-date-time';
import { zonedParts } from './zoned-parts';

/**
 * How far a time zone's wall clock is ahead of UTC at an instant.
 * @param instant Milliseconds since the epoch.
 * @param timeZone An IANA time zone.
 * @returns Returns the offset in milliseconds (positive east of Greenwich).
 */
export function zoneOffset(instant: number, timeZone: string): number {
  const wall: CivilDateTime = zonedParts(instant, timeZone);
  const wallAsUtc: number = Date.UTC(wall.year, wall.month - 1, wall.day, wall.hour, wall.minute, wall.second);
  return wallAsUtc - Math.floor(instant / 1000) * 1000;
}
