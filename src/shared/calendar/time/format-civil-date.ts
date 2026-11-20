import type { CivilDate } from './civil-date';

/**
 * Writes a date as `YYYY-MM-DD`.
 * @param date The date.
 * @returns Returns the text.
 */
export function formatCivilDate(date: CivilDate): string {
  const year: string = String(date.year).padStart(4, '0');
  const month: string = String(date.month).padStart(2, '0');
  const day: string = String(date.day).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
