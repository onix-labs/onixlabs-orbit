import type { AccountId } from '../accounts/account-id';
import type { MailMessageId } from './mail-message-id';

/**
 * Enough to find a message again: its id when it was seen, and, as the id changes when a message is
 * moved to another folder, its sender's address, subject and arrival.
 */
export interface MessageLookup {
  readonly accountId: AccountId;
  readonly messageId: MailMessageId;
  readonly subject: string;
  readonly from: string;
  /** When it arrived, as an ISO 8601 date and time. */
  readonly receivedAt: string;
}
