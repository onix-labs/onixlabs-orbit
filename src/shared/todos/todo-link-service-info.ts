import type { TodoLinkAccount } from './todo-link-account';
import type { TodoSyncService } from './todo-sync-service';

/**
 * An outside service a list can be linked to, and whether it can be used here and now.
 */
export interface TodoLinkServiceInfo {
  readonly service: TodoSyncService;
  readonly label: string;
  readonly isAvailable: boolean;
  /** Works, but is new or depends on something fragile; the screen says so. */
  readonly isExperimental: boolean;
  /** Linking needs one of `accounts`. */
  readonly needsAccount: boolean;
  readonly accounts: ReadonlyArray<TodoLinkAccount>;
  /** Why it is unavailable, or what to know before linking. */
  readonly note?: string | undefined;
  /** What stays in Orbit alone with this service, and why. */
  readonly limits?: string | undefined;
}
