import type { TodoId } from './todo-id';

/**
 * Names one to-do.
 */
export interface TodoRequest {
  readonly todoId: TodoId;
}
