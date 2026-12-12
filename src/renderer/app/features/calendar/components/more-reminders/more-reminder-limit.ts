import { CalendarSourceKind } from '@shared/calendar/models/calendar-source-kind';

/**
 * How many reminders beyond the first a kind of calendar keeps: none in Outlook, which has one
 * per event; four more in Google, which keeps five; ten more elsewhere (iCalendar alarms).
 * @param source The calendar's kind; `undefined` when none is chosen.
 * @returns Returns the number of further reminders the dialog offers.
 */
export function moreReminderLimit(source: CalendarSourceKind | undefined): number {
  switch (source) {
    case CalendarSourceKind.Microsoft:
    case CalendarSourceKind.Subscribed:
    case undefined:
      return 0;
    case CalendarSourceKind.Google:
      return 4;
    default:
      return 10;
  }
}
