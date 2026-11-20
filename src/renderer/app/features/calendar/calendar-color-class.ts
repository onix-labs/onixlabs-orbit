import type { CalendarColor } from '@shared/calendar/models/calendar-color';

/**
 * The class that gives an element a calendar's colour (see `_calendar-colors.scss`).
 * @param block The element's block name, such as `event`.
 * @param color The colour.
 * @returns Returns the class name.
 */
export function calendarColorClass(block: string, color: CalendarColor): string {
  return `${block}--${color}`;
}
