import type { Todo } from './todo';
import type { TodoList } from './todo-list';
import type { TodoSection } from './todo-section';

/**
 * One list, its sections and every to-do in it, as an export holds them.
 */
export interface ExportedTodoList {
  readonly list: TodoList;
  /** None in exports made before lists had sections. */
  readonly sections?: ReadonlyArray<TodoSection> | undefined;
  readonly todos: ReadonlyArray<Todo>;
}
