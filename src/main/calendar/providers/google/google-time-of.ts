import type { GoogleEventTimeDto } from './google-event-time-dto';

/**
 * Reads a Google event's start or end in Orbit's terms.
 * @param value The time, as Google sent it.
 * @returns Returns `YYYY-MM-DD` for an all-day event, an ISO instant otherwise, or `''` when there
 * is no time Orbit can read.
 */
export function googleTimeOf(value: GoogleEventTimeDto | null | undefined): string {
  if (typeof value?.date === 'string') {
    return value.date;
  }
  const instant: number = Date.parse(value?.dateTime ?? '');
  return Number.isNaN(instant) ? '' : new Date(instant).toISOString();
}
