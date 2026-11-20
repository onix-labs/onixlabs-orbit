import type { AccountId } from '../accounts/account-id';
import type { TodoListId } from './todo-list-id';
import type { TodoSyncService } from './todo-sync-service';

/**
 * Moves a list from the service it is linked to (if any) to another: a last sync with the old one,
 * then a new list at the new one with every to-do.
 */
export interface MoveTodoListRequest {
  readonly listId: TodoListId;
  readonly service: TodoSyncService;
  readonly accountId?: AccountId | undefined;
}
