import type { CalendarTodoDue } from '../models/calendar-todo-due';

/**
 * Gives a to-do shown on the calendar a new due day (and time), as the user dragged it.
 */
export interface MoveTodoRequest {
  readonly todoId: string;
  readonly due: CalendarTodoDue;
}
