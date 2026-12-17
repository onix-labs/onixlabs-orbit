import { CalendarColor } from '@shared/calendar/models/calendar-color';
import { CalendarSourceKind } from '@shared/calendar/models/calendar-source-kind';

/** Google's own event colours, read as Orbit's: it has no pink or teal of its own. */
const googleColors: ReadonlyArray<CalendarColor> = [
  CalendarColor.Amber,
  CalendarColor.Coral,
  CalendarColor.Violet,
  CalendarColor.Blue,
  CalendarColor.Cyan,
  CalendarColor.Green,
];

/**
 * Whether a kind of calendar keeps categories: Outlook and iCalendar do, Google doesn't.
 * @param source The calendar's kind.
 * @returns Returns `true` when it does.
 */
export function keepsCategories(source: CalendarSourceKind | undefined): boolean {
  return source !== undefined && source !== CalendarSourceKind.Google && source !== CalendarSourceKind.Subscribed;
}

/**
 * The colours an event of a kind of calendar can be given. Outlook colours an event only through
 * its categories (offered with their colours from the account's list), so it offers none.
 * @param source The calendar's kind.
 * @returns Returns the colours; none hides the choice.
 */
export function eventColorsFor(source: CalendarSourceKind | undefined): ReadonlyArray<CalendarColor> {
  switch (source) {
    case CalendarSourceKind.Google:
      return googleColors;
    case CalendarSourceKind.Microsoft:
    case CalendarSourceKind.Subscribed:
    case undefined:
      return [];
    default:
      return Object.values(CalendarColor);
  }
}
