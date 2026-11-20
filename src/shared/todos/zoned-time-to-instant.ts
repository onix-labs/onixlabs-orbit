import { timeZoneOffset } from './time-zone-offset';

/**
 * Finds the instant a wall-clock time happens in a time zone, without a time zone library.
 * @param date The day, as `YYYY-MM-DD`.
 * @param time The time of day, as `HH:MM`.
 * @param timeZone The IANA time zone, or none for the computer's own.
 * @returns Returns the instant; an unknown time zone is taken as the computer's own.
 */
export function zonedTimeToInstant(date: string, time: string, timeZone: string | undefined): Date {
  const [year, month, day]: ReadonlyArray<number> = date.split('-').map(Number);
  const [hour, minute]: ReadonlyArray<number> = time.split(':').map(Number);
  if (timeZone === undefined) {
    return new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1, hour ?? 0, minute ?? 0);
  }
  const wall: number = Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1, hour ?? 0, minute ?? 0);
  try {
    const first: number = wall - timeZoneOffset(new Date(wall), timeZone);
    // The offset at the guess can differ from the offset at the answer near a clock change.
    const second: number = wall - timeZoneOffset(new Date(first), timeZone);
    return new Date(second);
  } catch {
    return new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1, hour ?? 0, minute ?? 0);
  }
}
