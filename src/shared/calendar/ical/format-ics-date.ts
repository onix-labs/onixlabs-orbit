import type { CivilDate } from '../time/civil-date';

/**
 * Writes a date as an iCalendar DATE (`20261120`).
 * @param date The date.
 * @returns Returns the value.
 */
export function formatIcsDate(date: CivilDate): string {
  return `${String(date.year).padStart(4, '0')}${String(date.month).padStart(2, '0')}${String(date.day).padStart(2, '0')}`;
}
