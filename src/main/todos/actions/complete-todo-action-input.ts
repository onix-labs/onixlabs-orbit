import type { TodoId } from '@shared/todos/todo-id';

/**
 * The input of `todos.complete-todo`.
 */
export interface CompleteTodoActionInput {
  readonly todoId: TodoId;
  /** `false` reopens it; done by default. */
  readonly isCompleted?: boolean | undefined;
}
