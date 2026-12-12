import { Weekday } from '../time/weekday';
import type { CalendarSettings } from './calendar-settings';
import { CalendarViewKind } from './calendar-view-kind';
import { TimeGridDensity } from './time-grid-density';

/**
 * The calendar settings before the user changes any.
 */
export const defaultCalendarSettings: CalendarSettings = {
  weekStart: Weekday.Monday,
  workingDays: [Weekday.Monday, Weekday.Tuesday, Weekday.Wednesday, Weekday.Thursday, Weekday.Friday],
  workingHoursStart: 9 * 60,
  workingHoursEnd: 17 * 60 + 30,
  timeZone: '',
  defaultReminderMinutes: 15,
  defaultView: CalendarViewKind.Week,
  showWeekNumbers: false,
  secondTimeZone: '',
  density: TimeGridDensity.Comfortable,
};
