/**
 * A published calendar of a country's public holidays, to subscribe to without hunting for its
 * address.
 */
export interface HolidayCalendar {
  /** Unique in the list; the ISO 3166 code of the country it is for, then a part where needed. */
  readonly key: string;
  /** The ISO 3166 code of the country, to choose the user's own by default. */
  readonly region: string;
  /** Names the choice and, with " holidays", the calendar. */
  readonly name: string;
  readonly url: string;
}
