import type { TodoId } from '@shared/todos/todo-id';

/**
 * A local change a linked list has not pushed yet.
 */
export interface PendingTodoChange {
  readonly seq: number;
  readonly todoId: TodoId;
  /** The service's id for it, kept for deletions after the mapping is gone. */
  readonly remoteId?: string | undefined;
  readonly isDeleted: boolean;
}
