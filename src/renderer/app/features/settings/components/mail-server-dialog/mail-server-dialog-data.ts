import type { AccountId } from '@shared/accounts/account-id';

/**
 * What the mail-server dialog opens with: nothing to add an account, or the account to sign in again.
 */
export interface MailServerDialogData {
  readonly accountId?: AccountId | undefined;
  readonly email?: string | undefined;
}
