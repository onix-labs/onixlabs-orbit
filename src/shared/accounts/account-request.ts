import type { AccountId } from './account-id';

/**
 * A request about one account.
 */
export interface AccountRequest {
  readonly accountId: AccountId;
}
