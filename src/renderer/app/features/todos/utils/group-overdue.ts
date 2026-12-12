import type { Todo } from '@shared/todos/todo';

import type { TodoGroup } from '../models/todo-group';

/**
 * Splits Today's to-dos so the overdue ones stand together at the top, under their own heading.
 * With nothing overdue there is one group and no heading.
 * @param todos Today's to-dos, overdue ones included.
 * @param today Today, as `YYYY-MM-DD`.
 * @returns Returns the groups to show.
 */
export function groupOverdue(todos: ReadonlyArray<Todo>, today: string): ReadonlyArray<TodoGroup> {
  const isOverdue: (todo: Todo) => boolean = (todo: Todo): boolean => todo.due !== undefined && todo.due.date < today;
  const overdue: ReadonlyArray<Todo> = todos.filter(isOverdue);
  if (overdue.length === 0) {
    return [{ key: 'all', todos }];
  }
  return [
    { key: 'overdue', heading: 'Overdue', todos: overdue },
    { key: 'today', heading: 'Today', todos: todos.filter((todo: Todo): boolean => !isOverdue(todo)) },
  ];
}
