import type { CivilDateTime } from '../time/civil-date-time';

function two(value: number): string {
  return String(value).padStart(2, '0');
}

/**
 * Writes a wall-clock time as an iCalendar DATE-TIME (`20261120T090000`).
 * @param wall The wall-clock time.
 * @param isUtc Whether to mark it as UTC with a trailing `Z`.
 * @returns Returns the value.
 */
export function formatIcsDateTime(wall: CivilDateTime, isUtc: boolean): string {
  const date: string = `${String(wall.year).padStart(4, '0')}${two(wall.month)}${two(wall.day)}`;
  return `${date}T${two(wall.hour)}${two(wall.minute)}${two(wall.second)}${isUtc ? 'Z' : ''}`;
}
