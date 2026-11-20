import type { TodoListId } from './todo-list-id';

/**
 * Names one list.
 */
export interface TodoListRequest {
  readonly listId: TodoListId;
}
