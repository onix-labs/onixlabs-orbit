import type { Todo } from '@shared/todos/todo';

/**
 * The answer of `todos.read-todo`: the to-do in full, with the name of its list.
 */
export interface ReadTodoOutput extends Todo {
  readonly listName: string;
}
