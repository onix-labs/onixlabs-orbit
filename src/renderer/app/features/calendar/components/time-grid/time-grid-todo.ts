import type { CalendarTodo } from '@shared/calendar/models/calendar-todo';

/**
 * A to-do in the time grid: in the all-day row when it is due on the day, else at its time.
 */
export interface TimeGridTodo {
  readonly key: string;
  readonly todo: CalendarTodo;
  /** Its time on the calendar's clock, or empty for a to-do due on the day. */
  readonly time: string;
  /** How far down the day it sits, for a to-do due at a time. */
  readonly top: string;
  /** Its row in the all-day row, below the bars, for a to-do due on the day. */
  readonly row: number;
}
