import type { Todo } from './todo';
import type { TodoList } from './todo-list';

/**
 * One list and every to-do in it, as an export holds them.
 */
export interface ExportedTodoList {
  readonly list: TodoList;
  readonly todos: ReadonlyArray<Todo>;
}
