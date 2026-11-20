import type { AccountId } from '@shared/accounts/account-id';

/**
 * What the iCloud dialog opens with: nothing to add an account, or the account to sign in again.
 */
export interface AppleAccountDialogData {
  readonly accountId?: AccountId | undefined;
  readonly email?: string | undefined;
}
