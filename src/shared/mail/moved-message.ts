import type { MailFolderId } from './mail-folder-id';
import type { MailMessageId } from './mail-message-id';

/**
 * A message moved, with where it was, so the move can be undone.
 */
export interface MovedMessage {
  /** Its id now (Outlook gives a moved message a new one). */
  readonly id: MailMessageId;
  /** The folder it was in. */
  readonly fromFolderId: MailFolderId;
}
