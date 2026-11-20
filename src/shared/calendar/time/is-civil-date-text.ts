import { parseCivilDate } from './parse-civil-date';

/**
 * Checks that text is a real date written as `YYYY-MM-DD`.
 * @param text The text.
 * @returns Returns `true` when it is.
 */
export function isCivilDateText(text: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(text) && parseCivilDate(text) !== undefined;
}
