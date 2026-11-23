import type { MailFolderId } from '@shared/mail/mail-folder-id';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';

/**
 * A message as it was before a change made offline, to send the change from and to put back if
 * the service refuses it.
 */
export interface MessageBefore {
  readonly summary: MailMessageSummary;
  readonly folderIds: ReadonlyArray<MailFolderId>;
}
