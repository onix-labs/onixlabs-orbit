import type { CalendarSettings } from '@shared/calendar/models/calendar-settings';
import { CalendarViewKind } from '@shared/calendar/models/calendar-view-kind';
import { addDays } from '@shared/calendar/time/add-days';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { dayNumber } from '@shared/calendar/time/day-number';
import { startOfWeek } from '@shared/calendar/time/start-of-week';
import { Weekday } from '@shared/calendar/time/weekday';
import { weekdayOf } from '@shared/calendar/time/weekday-of';

/** How many days the agenda lists. */
export const agendaLength: number = 30;

const workDays: ReadonlyArray<Weekday> = [
  Weekday.Monday,
  Weekday.Tuesday,
  Weekday.Wednesday,
  Weekday.Thursday,
  Weekday.Friday,
];

function span(start: CivilDate, length: number): ReadonlyArray<CivilDate> {
  return Array.from({ length }, (_value: unknown, index: number): CivilDate => addDays(start, index));
}

/**
 * The days a view shows around the focused date: one day, a working week, a week, the six weeks a
 * month grid covers, the agenda's month ahead, or the focused date's whole year.
 * @param view The view.
 * @param focus The focused date.
 * @param settings The calendar settings (week start, working days).
 * @returns Returns the days, in order.
 */
export function viewDays(
  view: CalendarViewKind,
  focus: CivilDate,
  settings: CalendarSettings,
): ReadonlyArray<CivilDate> {
  switch (view) {
    case CalendarViewKind.Day:
      return [focus];
    case CalendarViewKind.WorkWeek: {
      const working: ReadonlyArray<Weekday> = settings.workingDays.length > 0 ? settings.workingDays : workDays;
      return span(startOfWeek(focus, settings.weekStart), 7).filter((date: CivilDate): boolean =>
        working.includes(weekdayOf(date)),
      );
    }
    case CalendarViewKind.Week:
      return span(startOfWeek(focus, settings.weekStart), 7);
    case CalendarViewKind.Month:
      return span(startOfWeek({ ...focus, day: 1 }, settings.weekStart), 42);
    case CalendarViewKind.Agenda:
      return span(focus, agendaLength);
    case CalendarViewKind.Year: {
      const first: CivilDate = { year: focus.year, month: 1, day: 1 };
      return span(first, dayNumber({ year: focus.year + 1, month: 1, day: 1 }) - dayNumber(first));
    }
  }
}
