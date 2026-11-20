import type { AccountId } from '@shared/accounts/account-id';

/**
 * Which list, at which account, a provider works on.
 */
export interface RemoteListTarget {
  readonly accountId?: AccountId | undefined;
  readonly remoteListId: string;
}
