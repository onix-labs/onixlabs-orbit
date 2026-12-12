import { CalendarViewKind } from '@shared/calendar/models/calendar-view-kind';

/**
 * The keys that switch view.
 */
export const viewShortcuts: ReadonlyMap<string, CalendarViewKind> = new Map<string, CalendarViewKind>([
  ['d', CalendarViewKind.Day],
  ['x', CalendarViewKind.WorkWeek],
  ['w', CalendarViewKind.Week],
  ['m', CalendarViewKind.Month],
  ['a', CalendarViewKind.Agenda],
  ['y', CalendarViewKind.Year],
]);
