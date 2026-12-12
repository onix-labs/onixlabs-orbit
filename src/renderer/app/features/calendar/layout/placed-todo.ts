import type { CalendarTodo } from '@shared/calendar/models/calendar-todo';
import type { CivilDate } from '@shared/calendar/time/civil-date';

/**
 * Where a due to-do sits in the calendar's zone: its day, and its minute after midnight when it is
 * due at a time.
 */
export interface PlacedTodo {
  readonly todo: CalendarTodo;
  readonly date: CivilDate;
  /** Minutes after midnight on the calendar's wall clock; none for a to-do due on the day. */
  readonly minute?: number | undefined;
  /** When it is due, as an instant; none for a to-do due on the day. */
  readonly instant?: number | undefined;
}
