import type { MailFolderId } from '@shared/mail/mail-folder-id';
import type { MailMessageId } from '@shared/mail/mail-message-id';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';

/**
 * What an account's own search found.
 */
export interface SearchHits {
  readonly messages: ReadonlyArray<MailMessageSummary>;
  /** Every folder each message is in, where messages carry labels (Gmail). */
  readonly folderIdsOf?: ReadonlyMap<MailMessageId, ReadonlyArray<MailFolderId>> | undefined;
}
