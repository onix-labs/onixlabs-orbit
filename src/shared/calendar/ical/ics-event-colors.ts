import { CalendarColor } from '../models/calendar-color';

/** The CSS colour name Orbit writes in an event's COLOR (RFC 7986) for each of its colours. */
const written: ReadonlyMap<CalendarColor, string> = new Map<CalendarColor, string>([
  [CalendarColor.Amber, 'orange'],
  [CalendarColor.Coral, 'coral'],
  [CalendarColor.Rose, 'crimson'],
  [CalendarColor.Violet, 'violet'],
  [CalendarColor.Blue, 'royalblue'],
  [CalendarColor.Cyan, 'deepskyblue'],
  [CalendarColor.Teal, 'lightseagreen'],
  [CalendarColor.Green, 'green'],
]);

/** CSS names other apps write, read as the Orbit colour nearest in hue. */
const read: ReadonlyMap<string, CalendarColor> = new Map<string, CalendarColor>([
  ...[...written].map(([color, name]: [CalendarColor, string]): [string, CalendarColor] => [name, color]),
  ['red', CalendarColor.Coral],
  ['tomato', CalendarColor.Coral],
  ['orangered', CalendarColor.Coral],
  ['darkorange', CalendarColor.Amber],
  ['gold', CalendarColor.Amber],
  ['yellow', CalendarColor.Amber],
  ['goldenrod', CalendarColor.Amber],
  ['pink', CalendarColor.Rose],
  ['hotpink', CalendarColor.Rose],
  ['deeppink', CalendarColor.Rose],
  ['magenta', CalendarColor.Violet],
  ['fuchsia', CalendarColor.Violet],
  ['purple', CalendarColor.Violet],
  ['orchid', CalendarColor.Violet],
  ['blue', CalendarColor.Blue],
  ['navy', CalendarColor.Blue],
  ['dodgerblue', CalendarColor.Blue],
  ['cornflowerblue', CalendarColor.Blue],
  ['cyan', CalendarColor.Cyan],
  ['aqua', CalendarColor.Cyan],
  ['skyblue', CalendarColor.Cyan],
  ['teal', CalendarColor.Teal],
  ['turquoise', CalendarColor.Teal],
  ['darkcyan', CalendarColor.Teal],
  ['lime', CalendarColor.Green],
  ['limegreen', CalendarColor.Green],
  ['forestgreen', CalendarColor.Green],
  ['seagreen', CalendarColor.Green],
]);

/**
 * The Orbit colour of an iCalendar COLOR value (a CSS colour name).
 * @param value The value.
 * @returns Returns the colour, or `undefined` for a name Orbit doesn't place.
 */
export function calendarColorOfIcs(value: string): CalendarColor | undefined {
  return read.get(value.trim().toLowerCase());
}

/**
 * The CSS colour name to write in COLOR for an Orbit colour.
 * @param color The colour.
 * @returns Returns the name.
 */
export function icsColorOf(color: CalendarColor): string {
  return written.get(color) ?? 'royalblue';
}
