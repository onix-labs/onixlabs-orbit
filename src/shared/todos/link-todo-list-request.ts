import type { AccountId } from '../accounts/account-id';
import type { TodoListId } from './todo-list-id';
import type { TodoSyncService } from './todo-sync-service';

/**
 * Links a list to an outside service: to one of its lists, or to a new list of the same name.
 */
export interface LinkTodoListRequest {
  readonly listId: TodoListId;
  readonly service: TodoSyncService;
  readonly accountId?: AccountId | undefined;
  /** The service's list to link to; none to make a new one. */
  readonly remoteListId?: string | undefined;
}
