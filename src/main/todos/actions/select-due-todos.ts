import { compareTodosByDue } from '@shared/todos/compare-todos-by-due';
import { isTodoOpen } from '@shared/todos/is-todo-open';
import type { Todo } from '@shared/todos/todo';

/**
 * Picks the open to-dos due on a day in a span, in the order they are due.
 * @param todos Every to-do.
 * @param from The first day, as `YYYY-MM-DD`.
 * @param to The last day, as `YYYY-MM-DD`.
 * @returns Returns the open to-dos due from `from` to `to`, both included.
 */
export function selectDueTodos(todos: ReadonlyArray<Todo>, from: string, to: string): ReadonlyArray<Todo> {
  return todos
    .filter(
      (todo: Todo): boolean =>
        isTodoOpen(todo) && todo.due !== undefined && todo.due.date >= from && todo.due.date <= to,
    )
    .sort(compareTodosByDue);
}
