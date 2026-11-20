import { compareTodosByDue } from './compare-todos-by-due';
import { matchesSmartList } from './matches-smart-list';
import { matchesTodoSearch } from './matches-todo-search';
import { SmartListKind } from './smart-list-kind';
import type { Todo } from './todo';
import type { TodoQuery } from './todo-query';

/**
 * Picks and orders the to-dos a query asks for. Shared by the main process and the preview, so both
 * show the same lists.
 * @param todos Every to-do.
 * @param query What to pick.
 * @param today Today, as `YYYY-MM-DD`.
 * @returns Returns the to-dos, in the order to show them.
 */
export function selectTodos(todos: ReadonlyArray<Todo>, query: TodoQuery, today: string): ReadonlyArray<Todo> {
  const picked: ReadonlyArray<Todo> = todos.filter(
    (todo: Todo): boolean =>
      (query.listId === undefined || todo.listId === query.listId) &&
      (query.smartList === undefined || matchesSmartList(todo, query.smartList, today)) &&
      (query.tag === undefined || todo.tags.includes(query.tag)) &&
      matchesTodoSearch(todo, query.search ?? ''),
  );
  if (query.smartList === SmartListKind.Completed) {
    return [...picked].sort((first: Todo, second: Todo): number =>
      (second.completedAt ?? second.updatedAt).localeCompare(first.completedAt ?? first.updatedAt),
    );
  }
  if (query.smartList !== undefined) {
    return [...picked].sort(compareTodosByDue);
  }
  return [...picked].sort((first: Todo, second: Todo): number => first.order - second.order);
}
