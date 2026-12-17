import type { Todo } from '@shared/todos/todo';
import type { TodoChanges } from '@shared/todos/todo-changes';

/**
 * The changes that make a to-do due on a day, keeping its time of day. A start date after that day
 * moves back to it, so the to-do shows on the day it is now due.
 * @param todo The to-do, when it is known.
 * @param date The day, as `YYYY-MM-DD`.
 * @returns Returns the changes.
 */
export function dueOnChanges(todo: Todo | undefined, date: string): TodoChanges {
  const startDate: string | undefined = todo?.startDate;
  return {
    due: { ...todo?.due, date },
    ...(startDate !== undefined && startDate > date ? { startDate: date } : {}),
  };
}
