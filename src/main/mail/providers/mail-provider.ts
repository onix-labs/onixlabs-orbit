import type { MailAttachmentId } from '@shared/mail/mail-attachment-id';
import type { MailFolder } from '@shared/mail/mail-folder';
import type { MailFolderId } from '@shared/mail/mail-folder-id';
import type { MailMessageId } from '@shared/mail/mail-message-id';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import type { OutgoingMail } from '@shared/mail/outgoing-mail';

import type { CalendarReply } from '../cross-part/calendar-reply';
import type { AttachmentContent } from './attachment-content';
import type { FetchedMessage } from './fetched-message';
import type { FolderSyncPage } from './folder-sync-page';

/**
 * One account's mailbox at its provider (Microsoft Graph, Gmail, or the pretend inbox). Every
 * network answer is checked at this boundary; what comes out is Orbit's own models.
 */
export abstract class MailProvider {
  public abstract listFolders(): Promise<ReadonlyArray<MailFolder>>;

  /**
   * Fetches what changed in a folder.
   * @param folder The folder.
   * @param cursor Where the last sync stopped, or `undefined` for the first sync.
   * @returns Returns one page of changes.
   */
  public abstract syncFolder(folder: MailFolder, cursor: string | undefined): Promise<FolderSyncPage>;

  public abstract getMessage(summary: MailMessageSummary): Promise<FetchedMessage>;

  public abstract getAttachment(messageId: MailMessageId, attachmentId: MailAttachmentId): Promise<AttachmentContent>;

  /**
   * Sends a message. Only ever called because the user pressed Send, or approved an agent's request.
   * @param mail What the user wrote.
   * @param original The message replied to or forwarded.
   */
  public abstract send(mail: OutgoingMail, original: MailMessageSummary | undefined): Promise<void>;

  /**
   * Sends an invitation reply to its organiser. Only ever called because the user pressed Accept,
   * Maybe or Decline on an invitation kept only in Orbit, under a note that a reply will be sent.
   * @param reply The reply.
   */
  public abstract sendCalendarReply(reply: CalendarReply): Promise<void>;

  /**
   * Saves a draft in the account's Drafts folder, without sending it.
   * @param mail What was written.
   * @param original The message replied to or forwarded.
   * @returns Returns the draft's id.
   */
  public abstract saveDraft(mail: OutgoingMail, original: MailMessageSummary | undefined): Promise<MailMessageId>;

  /**
   * Moves a message.
   * @param message The message.
   * @param destination The folder to move it to.
   * @returns Returns its id afterwards (Microsoft Graph gives a moved message a new id).
   */
  public abstract move(message: MailMessageSummary, destination: MailFolderId): Promise<MailMessageId>;

  /**
   * Archives a message: Graph's Archive folder, or Gmail's "remove from the inbox".
   * @param message The message.
   * @returns Returns its id afterwards.
   */
  public abstract archive(message: MailMessageSummary): Promise<MailMessageId>;

  public abstract setRead(message: MailMessageSummary, isRead: boolean): Promise<void>;

  public abstract setFlagged(message: MailMessageSummary, isFlagged: boolean): Promise<void>;

  /**
   * Deletes a message for good. Moving to the Deleted folder is a `move`.
   * @param message The message.
   */
  public abstract deletePermanently(message: MailMessageSummary): Promise<void>;
}
