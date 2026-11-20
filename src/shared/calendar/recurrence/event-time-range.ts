import { startOfDay } from '../time/start-of-day';
import { parseCivilDate } from '../time/parse-civil-date';
import { parseInstant } from '../time/parse-instant';
import type { CivilDate } from '../time/civil-date';

/**
 * The instant an event time names: an instant as written, or for a date, the start of that day in
 * the viewer's zone (an all-day event is the same calendar day wherever the viewer is).
 * @param text The event time.
 * @param viewTimeZone The viewer's zone.
 * @returns Returns milliseconds since the epoch, or `NaN` for text that is not an event time.
 */
export function eventTimeRange(text: string, viewTimeZone: string): number {
  const instant: number | undefined = parseInstant(text);
  if (instant !== undefined) {
    return instant;
  }
  const date: CivilDate | undefined = parseCivilDate(text);
  return date === undefined ? Number.NaN : startOfDay(date, viewTimeZone);
}
