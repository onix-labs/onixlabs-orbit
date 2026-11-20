import type { AccountId } from '../accounts/account-id';

/**
 * A connected account a list can be linked through.
 */
export interface TodoLinkAccount {
  readonly id: AccountId;
  readonly email: string;
  readonly displayName: string;
}
