import type { TodoListId } from './todo-list-id';

/**
 * Puts the lists in a new order: the first id comes first.
 */
export interface ReorderTodoListsRequest {
  readonly listIds: ReadonlyArray<TodoListId>;
}
