import type { TodoListId } from './todo-list-id';

/**
 * What one sync of a linked list did.
 */
export interface TodoSyncResult {
  readonly listId: TodoListId;
  /** To-dos created or changed in Orbit from the service. */
  readonly pulled: number;
  /** To-dos created, changed or deleted at the service from Orbit. */
  readonly pushed: number;
  /** To-dos deleted at the service, kept in Orbit as completed and archived. */
  readonly archived: number;
  readonly syncedAt: string;
}
