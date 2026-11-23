import type { AccountId } from '../accounts/account-id';
import type { MailMessageId } from './mail-message-id';

/**
 * A message snoozed until a time.
 */
export interface SnoozedMail {
  readonly accountId: AccountId;
  readonly messageId: MailMessageId;
  readonly subject: string;
  readonly from: string;
  readonly until: string;
}
