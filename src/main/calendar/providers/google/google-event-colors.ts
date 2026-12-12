import { CalendarColor } from '@shared/calendar/models/calendar-color';

import { nearestCalendarColor } from '../nearest-calendar-color';

/** Google's event colours by `colorId` (Lavender to Tomato), as its `colors.get` lists them. */
const googleEventHexes: ReadonlyMap<string, string> = new Map<string, string>([
  ['1', '#7986cb'],
  ['2', '#33b679'],
  ['3', '#8e24aa'],
  ['4', '#e67c73'],
  ['5', '#f6bf26'],
  ['6', '#f4511e'],
  ['7', '#039be5'],
  ['8', '#616161'],
  ['9', '#3f51b5'],
  ['10', '#0b8043'],
  ['11', '#d50000'],
]);

/**
 * The Google colour each Orbit colour is written as. Google has no pink or teal of its own, so
 * those go to the nearest it has; the event window offers only the colours Google keeps.
 */
const googleColorIds: ReadonlyMap<CalendarColor, string> = new Map<CalendarColor, string>([
  [CalendarColor.Amber, '5'],
  [CalendarColor.Coral, '6'],
  [CalendarColor.Rose, '4'],
  [CalendarColor.Violet, '3'],
  [CalendarColor.Blue, '9'],
  [CalendarColor.Cyan, '7'],
  [CalendarColor.Teal, '2'],
  [CalendarColor.Green, '10'],
]);

/**
 * The Orbit colour nearest a Google event's own.
 * @param colorId Google's `colorId`.
 * @returns Returns the colour, or `undefined` for none or Graphite.
 */
export function calendarColorOfGoogle(colorId: string | null | undefined): CalendarColor | undefined {
  return nearestCalendarColor(googleEventHexes.get(colorId ?? ''));
}

/**
 * The `colorId` to write for an Orbit colour.
 * @param color The colour; `undefined` for the calendar's own.
 * @returns Returns the id, or `null`, which puts the event back to its calendar's colour.
 */
export function googleColorIdOf(color: CalendarColor | undefined): string | null {
  return color === undefined ? null : (googleColorIds.get(color) ?? null);
}
