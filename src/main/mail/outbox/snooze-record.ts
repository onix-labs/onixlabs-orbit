import type { AccountId } from '@shared/accounts/account-id';
import type { MailMessageId } from '@shared/mail/mail-message-id';

/**
 * A message snoozed until a time.
 */
export interface SnoozeRecord {
  readonly accountId: AccountId;
  readonly messageId: MailMessageId;
  readonly until: number;
  readonly subject: string;
  readonly sender: string;
}
