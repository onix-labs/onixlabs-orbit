import type { TodoListColour } from './todo-list-colour';

/**
 * Adds a list.
 */
export interface CreateTodoListRequest {
  readonly name: string;
  readonly colour?: TodoListColour | undefined;
  readonly icon?: string | undefined;
}
