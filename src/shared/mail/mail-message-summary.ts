import type { AccountId } from '../accounts/account-id';
import type { MailAddress } from './mail-address';
import type { MailCategory } from './mail-category';
import type { MailFolderId } from './mail-folder-id';
import type { MailMessageId } from './mail-message-id';
import type { MailThreadId } from './mail-thread-id';

/**
 * A message as the message list shows it, without its body.
 */
export interface MailMessageSummary {
  readonly accountId: AccountId;
  readonly id: MailMessageId;
  readonly folderId: MailFolderId;
  readonly threadId: MailThreadId;
  readonly from: MailAddress;
  readonly to: ReadonlyArray<MailAddress>;
  readonly subject: string;
  /** The first line or so of the text. Untrusted: written by the sender. */
  readonly preview: string;
  /** When it arrived, as an ISO 8601 date and time. */
  readonly receivedAt: string;
  readonly isRead: boolean;
  readonly isFlagged: boolean;
  readonly hasAttachments: boolean;
  /** The inbox tab the service sorted it into, where it sorts (Outlook's Focused, Gmail's categories). */
  readonly category?: MailCategory | undefined;
}
