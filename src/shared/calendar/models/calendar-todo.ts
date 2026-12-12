import type { CalendarTodoDue } from './calendar-todo-due';

/**
 * An open to-do with a due day, as the calendar shows it.
 */
export interface CalendarTodo {
  /** The to-dos part's id for it. */
  readonly id: string;
  readonly title: string;
  readonly due: CalendarTodoDue;
}
