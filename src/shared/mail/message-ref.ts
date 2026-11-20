import type { AccountId } from '../accounts/account-id';
import type { MailMessageId } from './mail-message-id';

/**
 * One message of one account.
 */
export interface MessageRef {
  readonly accountId: AccountId;
  readonly messageId: MailMessageId;
}
