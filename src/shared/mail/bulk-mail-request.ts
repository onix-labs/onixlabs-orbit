import type { AccountId } from '../accounts/account-id';
import type { BulkAction } from './bulk-action';
import type { MailFolderId } from './mail-folder-id';
import type { MailMessageId } from './mail-message-id';

/**
 * Something done to many messages of one account at once, sent to its service in batches.
 */
export interface BulkMailRequest {
  readonly accountId: AccountId;
  readonly messageIds: ReadonlyArray<MailMessageId>;
  readonly action: BulkAction;
  /** Where to, for a move. */
  readonly folderId?: MailFolderId | undefined;
  /** The folder they are listed in, where messages can be in several (Gmail). */
  readonly fromFolderId?: MailFolderId | undefined;
}
