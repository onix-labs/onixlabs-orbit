import type { TodoDraft } from './todo-draft';
import type { TodoListId } from './todo-list-id';

/**
 * Adds a to-do to a list.
 */
export interface CreateTodoRequest {
  readonly listId: TodoListId;
  readonly todo: TodoDraft;
}
