import type { CivilDate } from '@shared/calendar/time/civil-date';

/**
 * Writes a date in the user's locale.
 * @param date The date.
 * @param options Which parts to show.
 * @returns Returns the text.
 */
export function formatDate(date: CivilDate, options: Intl.DateTimeFormatOptions): string {
  // A date has no zone; noon UTC names the same calendar day everywhere it is formatted.
  return new Intl.DateTimeFormat(undefined, { ...options, timeZone: 'UTC' }).format(
    Date.UTC(date.year, date.month - 1, date.day, 12),
  );
}
