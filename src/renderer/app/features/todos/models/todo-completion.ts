import type { TodoId } from '@shared/todos/todo-id';

/**
 * A to-do ticked or unticked.
 */
export interface TodoCompletion {
  readonly todoId: TodoId;
  readonly isCompleted: boolean;
}
