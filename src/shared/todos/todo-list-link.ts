import type { AccountId } from '../accounts/account-id';
import type { TodoSyncService } from './todo-sync-service';

/**
 * The one outside service a list is linked to, and where the last sync left off.
 */
export interface TodoListLink {
  readonly service: TodoSyncService;
  /** The connected account, for services that need one (Microsoft To Do). */
  readonly accountId?: AccountId | undefined;
  readonly remoteListId: string;
  readonly remoteListName: string;
  readonly linkedAt: string;
  readonly lastSyncedAt?: string | undefined;
  /** Why the last sync failed, in words a person can read; none when it worked. */
  readonly lastError?: string | undefined;
  /** To-dos changed in Orbit that the next sync will send. */
  readonly waiting?: number | undefined;
}
