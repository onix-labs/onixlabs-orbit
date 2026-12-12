import type { Weekday } from '../time/weekday';
import type { CalendarId } from './calendar-id';
import type { CalendarViewKind } from './calendar-view-kind';
import type { TimeGridDensity } from './time-grid-density';

/**
 * The calendar's own settings.
 */
export interface CalendarSettings {
  readonly weekStart: Weekday;
  readonly workingDays: ReadonlyArray<Weekday>;
  /** Minutes after midnight. */
  readonly workingHoursStart: number;
  readonly workingHoursEnd: number;
  /** Where new events go; Orbit's own calendar when unset. */
  readonly defaultCalendarId?: CalendarId | undefined;
  /** An IANA time zone, or empty to follow the computer. */
  readonly timeZone: string;
  readonly defaultReminderMinutes?: number | undefined;
  readonly defaultView: CalendarViewKind;
  /** Whether to-dos due on the days shown appear among the events; off until the user turns it on. */
  readonly showTodos?: boolean | undefined;
  /** Week numbers beside the month view and the mini month. */
  readonly showWeekNumbers: boolean;
  /** An IANA time zone shown beside the day and week views, or empty for none. */
  readonly secondTimeZone: string;
  /** How tall an hour is in the day and week views. */
  readonly density: TimeGridDensity;
  /** The hour the day and week views open at; the start of working hours when unset. */
  readonly startHour?: number | undefined;
}
