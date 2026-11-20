import type { TodoId } from './todo-id';

/**
 * Marks a to-do done, or open again.
 */
export interface CompleteTodoRequest {
  readonly todoId: TodoId;
  readonly isCompleted: boolean;
}
