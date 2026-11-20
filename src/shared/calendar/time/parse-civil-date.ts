import type { CivilDate } from './civil-date';
import { daysInMonth } from './days-in-month';

const pattern: RegExp = /^(\d{4})-?(\d{2})-?(\d{2})$/;

/**
 * Reads a date written as `YYYY-MM-DD` or `YYYYMMDD`.
 * @param text The text.
 * @returns Returns the date, or `undefined` when the text is not a real date.
 */
export function parseCivilDate(text: string): CivilDate | undefined {
  const match: RegExpExecArray | null = pattern.exec(text.trim());
  if (match === null) {
    return undefined;
  }
  const year: number = Number(match[1]);
  const month: number = Number(match[2]);
  const day: number = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) {
    return undefined;
  }
  return { year, month, day };
}
