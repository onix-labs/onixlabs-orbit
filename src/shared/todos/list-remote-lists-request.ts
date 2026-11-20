import type { AccountId } from '../accounts/account-id';
import type { TodoSyncService } from './todo-sync-service';

/**
 * Asks a service which lists it has.
 */
export interface ListRemoteListsRequest {
  readonly service: TodoSyncService;
  readonly accountId?: AccountId | undefined;
}
