import type { CalendarTodo } from '@shared/calendar/models/calendar-todo';

/**
 * A to-do due on a day of the month or the agenda, as drawn.
 */
export interface ShownTodo {
  readonly key: string;
  readonly todo: CalendarTodo;
  /** Its time on the calendar's clock, or empty for a to-do due on the day. */
  readonly time: string;
}
