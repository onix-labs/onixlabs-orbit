import type { TodoChanges } from './todo-changes';
import type { TodoId } from './todo-id';

/**
 * Changes a to-do.
 */
export interface UpdateTodoRequest {
  readonly todoId: TodoId;
  readonly changes: TodoChanges;
}
