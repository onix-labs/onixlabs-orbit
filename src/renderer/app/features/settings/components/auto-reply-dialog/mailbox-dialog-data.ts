import type { AccountId } from '@shared/accounts/account-id';
import type { AccountProvider } from '@shared/accounts/account-provider';

/**
 * The account the out-of-office or rules window opens for.
 */
export interface MailboxDialogData {
  readonly accountId: AccountId;
  readonly email: string;
  readonly provider: AccountProvider;
}
