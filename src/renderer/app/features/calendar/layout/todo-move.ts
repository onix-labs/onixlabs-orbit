import type { CalendarTodo } from '@shared/calendar/models/calendar-todo';
import type { CalendarTodoDue } from '@shared/calendar/models/calendar-todo-due';

/**
 * A to-do dragged on the calendar, and when it is due now.
 */
export interface TodoMove {
  readonly todo: CalendarTodo;
  readonly due: CalendarTodoDue;
}
