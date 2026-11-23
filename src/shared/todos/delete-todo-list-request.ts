import type { TodoListId } from './todo-list-id';

/**
 * Deletes a list from Orbit, and, when the user chose it, the linked service's copy too.
 */
export interface DeleteTodoListRequest {
  readonly listId: TodoListId;
  /** Also delete the list (and its to-dos) at the linked service. Off unless chosen. */
  readonly alsoAtService?: boolean | undefined;
}
