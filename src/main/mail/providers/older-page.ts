import type { MailFolderId } from '@shared/mail/mail-folder-id';
import type { MailMessageId } from '@shared/mail/mail-message-id';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';

/**
 * A page of a folder's older mail, fetched when the user scrolls to the end of what is kept.
 */
export interface OlderPage {
  /** Messages older than any kept, newest first. */
  readonly messages: ReadonlyArray<MailMessageSummary>;
  /** Every folder each message is in, where messages carry labels (Gmail). */
  readonly folderIdsOf?: ReadonlyMap<MailMessageId, ReadonlyArray<MailFolderId>> | undefined;
  /** Where the next page starts, or `undefined` when this was the folder's oldest mail. */
  readonly cursor: string | undefined;
}
