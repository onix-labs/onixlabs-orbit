import type { TodoListColour } from './todo-list-colour';
import type { TodoListId } from './todo-list-id';

/**
 * Renames a list, or changes its colour or icon.
 */
export interface UpdateTodoListRequest {
  readonly listId: TodoListId;
  readonly name?: string | undefined;
  readonly colour?: TodoListColour | undefined;
  readonly icon?: string | undefined;
}
