import { isCivilDateText } from '../time/is-civil-date-text';
import { parseInstant } from '../time/parse-instant';

/**
 * Checks that text is an event time: an ISO instant for a timed event, or `YYYY-MM-DD` for an
 * all-day one.
 * @param text The text.
 * @returns Returns `true` when it is.
 */
export function isEventTimeText(text: string): boolean {
  return isCivilDateText(text) || parseInstant(text) !== undefined;
}
