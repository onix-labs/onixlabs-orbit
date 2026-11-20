import { CalendarColor } from '@shared/calendar/models/calendar-color';

import type { GraphCalendarDto } from './graph-calendar-dto';

const named: ReadonlyMap<string, CalendarColor> = new Map<string, CalendarColor>([
  ['lightBlue', CalendarColor.Blue],
  ['lightGreen', CalendarColor.Green],
  ['lightOrange', CalendarColor.Amber],
  ['lightGray', CalendarColor.Cyan],
  ['lightYellow', CalendarColor.Amber],
  ['lightTeal', CalendarColor.Teal],
  ['lightPink', CalendarColor.Rose],
  ['lightBrown', CalendarColor.Coral],
  ['lightRed', CalendarColor.Coral],
  ['maxColor', CalendarColor.Violet],
]);

/**
 * The nearest Pebble calendar colour to an Outlook calendar's colour.
 * @param calendar The calendar.
 * @returns Returns the colour, or `undefined` when Outlook chose automatically.
 */
export function colorOfGraphCalendar(calendar: GraphCalendarDto): CalendarColor | undefined {
  return named.get(calendar.color ?? '');
}
