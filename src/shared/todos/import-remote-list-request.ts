import type { AccountId } from '../accounts/account-id';
import type { TodoSyncService } from './todo-sync-service';

/**
 * Copies a service's list into a new Orbit list, linked to it.
 */
export interface ImportRemoteListRequest {
  readonly service: TodoSyncService;
  readonly accountId?: AccountId | undefined;
  readonly remoteListId: string;
}
