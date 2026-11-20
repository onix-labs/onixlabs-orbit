import type { CivilDateTime } from './civil-date-time';
import { zoneOffset } from './zone-offset';
import { zonedParts } from './zoned-parts';

const day: number = 86_400_000;

function sameWallTime(left: CivilDateTime, right: CivilDateTime): boolean {
  return (
    left.year === right.year &&
    left.month === right.month &&
    left.day === right.day &&
    left.hour === right.hour &&
    left.minute === right.minute &&
    left.second === right.second
  );
}

/**
 * The instant a wall-clock time in a time zone names. When the clocks go back and the time happens
 * twice, the first is chosen (as RFC 5545 asks); when the clocks go forward and the time never
 * happens, it moves forward by the gap, so 01:30 on the morning London skips from 01:00 to 02:00
 * becomes 02:30.
 * @param wall The wall-clock date and time.
 * @param timeZone An IANA time zone.
 * @returns Returns milliseconds since the epoch.
 */
export function instantFromZoned(wall: CivilDateTime, timeZone: string): number {
  const wallAsUtc: number = Date.UTC(wall.year, wall.month - 1, wall.day, wall.hour, wall.minute, wall.second);
  // The offsets a day either side cover any transition near this time; one of them applies.
  const before: number = zoneOffset(wallAsUtc - day, timeZone);
  const after: number = zoneOffset(wallAsUtc + day, timeZone);
  const valid: Array<number> = [...new Set<number>([before, after])]
    .map((offset: number): number => wallAsUtc - offset)
    .filter((candidate: number): boolean => sameWallTime(zonedParts(candidate, timeZone), wall))
    .sort((left: number, right: number): number => left - right);
  // In a gap neither fits: the offset from before the transition lands after it.
  return valid[0] ?? wallAsUtc - before;
}
