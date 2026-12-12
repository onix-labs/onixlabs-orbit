import type { HolidayCalendar } from './holiday-calendar';

/**
 * The holiday calendar of the country the user's language names ("en-GB" names the United
 * Kingdom), so the likeliest choice is already made.
 * @param calendars The choices.
 * @param locale A BCP 47 language tag, such as `navigator.language`.
 * @returns Returns the choice, or the first in the list when the language names no country on it.
 */
export function holidayCalendarForLocale(
  calendars: ReadonlyArray<HolidayCalendar>,
  locale: string,
): HolidayCalendar | undefined {
  let region: string | undefined;
  try {
    region = new Intl.Locale(locale).maximize().region;
  } catch {
    region = undefined;
  }
  return (
    calendars.find((calendar: HolidayCalendar): boolean => calendar.key === region) ??
    calendars.find((calendar: HolidayCalendar): boolean => calendar.region === region) ??
    calendars[0]
  );
}
