import { NetworkError } from '../../net/network-error';
import type { AttachmentWriter } from './attachment-writer';
import { attachmentPieceBytes } from './attachment-piece-bytes';
import type { MailAttachment } from '@shared/mail/mail-attachment';
import type { MailAttachmentId } from '@shared/mail/mail-attachment-id';
import type { MailFolder } from '@shared/mail/mail-folder';
import type { MailFolderId } from '@shared/mail/mail-folder-id';
import type { MailSearchFilters } from '@shared/mail/mail-search-filters';
import type { MailMessageId } from '@shared/mail/mail-message-id';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import type { OutgoingMail } from '@shared/mail/outgoing-mail';

import type { OutgoingAttachment } from '../compose/outgoing-attachment';
import type { CalendarMessage } from '../cross-part/calendar-message';
import type { AttachmentContent } from './attachment-content';
import type { InlinePart } from './inline-part';
import { inlinePictureLimits } from './inline-picture-limits';
import type { FetchedMessage } from './fetched-message';
import type { FolderSyncPage } from './folder-sync-page';
import type { BatchOutcome } from './batch-outcome';
import type { MailReport } from './mail-report';
import type { MessageChange } from './message-change';
import type { OlderPage } from './older-page';
import type { SearchHits } from './search-hits';
import { MailFolderModel } from './mail-folder-model';
import { MailUnsupportedError } from '../errors/mail-unsupported-error';

/**
 * One account's mailbox at its provider (Microsoft Graph, Gmail, or the pretend inbox). Every
 * network answer is checked at this boundary; what comes out is Orbit's own models.
 */
export abstract class MailProvider {
  /** How the account files messages; one folder each unless the provider says otherwise. */
  public get folderModel(): MailFolderModel {
    return MailFolderModel.OneFolder;
  }

  public abstract listFolders(): Promise<ReadonlyArray<MailFolder>>;

  /** Lets go of any connection the provider holds open; most hold none. */
  public async close(): Promise<void> {
    await Promise.resolve();
  }

  /**
   * Fetches what changed in a folder.
   * @param folder The folder.
   * @param cursor Where the last sync stopped, or `undefined` for the first sync.
   * @returns Returns one page of changes.
   */
  public abstract syncFolder(folder: MailFolder, cursor: string | undefined): Promise<FolderSyncPage>;

  public abstract getMessage(summary: MailMessageSummary): Promise<FetchedMessage>;

  /**
   * Searches the account itself, with the service's own search, for mail older than what is kept.
   * What the user typed reaches the service only as quoted text.
   * @param query What the user typed.
   * @param filters The filters chosen.
   * @param folder One folder, or every folder.
   * @param limit How many, at most.
   * @returns Returns what it found.
   */
  public abstract searchServer(
    query: string,
    filters: MailSearchFilters | undefined,
    folder: MailFolder | undefined,
    limit: number,
  ): Promise<SearchHits>;

  /**
   * Fetches a page of a folder's older mail, when the user scrolls to the end of what is kept.
   * @param folder The folder.
   * @param cursor Where the last older page stopped, or `undefined` for the first.
   * @param before The oldest message kept, as an ISO date and time, for the first page.
   * @returns Returns the page.
   */
  public abstract fetchOlder(
    folder: MailFolder,
    cursor: string | undefined,
    before: string | undefined,
  ): Promise<OlderPage>;

  public abstract getAttachment(messageId: MailMessageId, attachmentId: MailAttachmentId): Promise<AttachmentContent>;

  /** Whether the service itself can hold a message to send later, so it goes with Orbit closed. */
  public readonly canScheduleSend: boolean = false;

  /**
   * Sends a message later: the service holds it until the time. Only where `canScheduleSend`.
   * @param _mail The message, with `sendAt`.
   * @param _original The message it answers, if any.
   * @param _attachments Its files.
   * @param _scheduleId Orbit's id for it, to find it again to cancel.
   */
  public async scheduleSend(
    _mail: OutgoingMail,
    _original: MailMessageSummary | undefined,
    _attachments: ReadonlyArray<OutgoingAttachment>,
    _scheduleId: string,
  ): Promise<void> {
    await Promise.reject(new MailUnsupportedError('This account’s service can’t send later.'));
  }

  /**
   * Takes back a message the service holds to send later.
   * @param _scheduleId Orbit's id for it.
   * @returns Returns `false` when it already went.
   */
  public async cancelScheduledSend(_scheduleId: string): Promise<boolean> {
    return Promise.reject(new MailUnsupportedError('This account’s service can’t send later.'));
  }

  /**
   * Fetches an attachment's content a piece at a time, handing each piece on as it comes, so a
   * large file is never held whole. By default the content comes whole from `getAttachment` (the
   * service gives no pieces) and is handed on in pieces.
   * @param messageId The message.
   * @param attachment The attachment, with its size.
   * @param write Takes each piece.
   * @param signal Stops it.
   */
  public async downloadAttachment(
    messageId: MailMessageId,
    attachment: MailAttachment,
    write: AttachmentWriter,
    signal: AbortSignal,
  ): Promise<void> {
    const content: AttachmentContent = await this.getAttachment(messageId, attachment.id);
    for (let start: number = 0; start < content.bytes.length; start += attachmentPieceBytes) {
      signal.throwIfAborted();
      await write(content.bytes.subarray(start, start + attachmentPieceBytes));
    }
  }

  /**
   * A message as it was sent: its headers and body in MIME, for View Source.
   * @param _message The message.
   * @returns Returns the source text.
   */
  public async getSource(_message: MailMessageSummary): Promise<string> {
    return Promise.reject(new MailUnsupportedError('This account can’t show a message’s source.'));
  }

  /**
   * The pictures a message carries for its body to show in place (`cid:`), within the limits.
   * By default each named in the message's attachments is fetched in turn.
   * @param message The message.
   * @param attachments Its attachments, as its details list them.
   * @returns Returns the pictures' bytes, unchecked: the caller checks what they really are.
   */
  public async inlineParts(
    message: MailMessageSummary,
    attachments: ReadonlyArray<MailAttachment>,
  ): Promise<ReadonlyArray<InlinePart>> {
    const parts: Array<InlinePart> = [];
    const named: ReadonlyArray<MailAttachment> = attachments
      .filter(
        (attachment: MailAttachment): boolean =>
          attachment.contentId !== undefined && attachment.size <= inlinePictureLimits.eachBytes,
      )
      .slice(0, inlinePictureLimits.count);
    for (const attachment of named) {
      const content: AttachmentContent = await this.getAttachment(message.id, attachment.id);
      if (attachment.contentId !== undefined) {
        parts.push({ contentId: attachment.contentId, bytes: content.bytes });
      }
    }
    return parts;
  }

  /**
   * Sends a message. Only ever called because the user pressed Send, or approved an agent's request.
   * @param mail What the user wrote.
   * @param original The message replied to or forwarded.
   * @param attachments The files that go with it.
   */
  public abstract send(
    mail: OutgoingMail,
    original: MailMessageSummary | undefined,
    attachments?: ReadonlyArray<OutgoingAttachment>,
  ): Promise<void>;

  /**
   * Sends an iTIP message: a reply to an invitation's organiser, or an invitation, update or
   * cancellation to a meeting's attendees. Only ever called because the user pressed Accept, Maybe
   * or Decline on an invitation kept only in Orbit, or saved or deleted a meeting on one of Orbit's
   * own calendars, under a note that the people would be told.
   * @param message The message.
   */
  public abstract sendCalendarMessage(message: CalendarMessage): Promise<void>;

  /**
   * Saves a draft in the account's Drafts folder, without sending it.
   * @param mail What was written.
   * @param original The message replied to or forwarded.
   * @param attachments The files that go with it.
   * @returns Returns the draft's id.
   */
  public abstract saveDraft(
    mail: OutgoingMail,
    original: MailMessageSummary | undefined,
    attachments?: ReadonlyArray<OutgoingAttachment>,
  ): Promise<MailMessageId>;

  /**
   * Replaces a draft in the account's Drafts folder with what is written now, so saving again and
   * again leaves one draft. A draft deleted elsewhere in the meantime is made again.
   * @param draftId The draft as saved before.
   * @param mail What is written now.
   * @param original The message replied to or forwarded.
   * @param attachments The files that go with it.
   * @returns Returns the draft's id now.
   */
  public abstract updateDraft(
    draftId: MailMessageId,
    mail: OutgoingMail,
    original: MailMessageSummary | undefined,
    attachments?: ReadonlyArray<OutgoingAttachment>,
  ): Promise<MailMessageId>;

  /**
   * Deletes a draft for good, as when it is sent or the user discards it. One already gone is fine.
   * @param draftId The draft.
   */
  public abstract deleteDraft(draftId: MailMessageId): Promise<void>;

  /**
   * Moves a message.
   * @param message The message.
   * @param destination The folder to move it to.
   * @param source The folder it is moved out of, where a message can be in several (Gmail's
   * labels); one-folder providers ignore it.
   * @returns Returns its id afterwards (Microsoft Graph gives a moved message a new id).
   */
  public abstract move(
    message: MailMessageSummary,
    destination: MailFolderId,
    source?: MailFolderId,
  ): Promise<MailMessageId>;

  /**
   * Archives a message: Graph's Archive folder, or Gmail's "remove from the inbox".
   * @param message The message.
   * @returns Returns its id afterwards.
   */
  public abstract archive(message: MailMessageSummary): Promise<MailMessageId>;

  public abstract setRead(message: MailMessageSummary, isRead: boolean): Promise<void>;

  /**
   * Moves many messages; providers that can batch override this.
   * @param messages The messages.
   * @param destination The folder.
   * @param source The folder they are listed in, where messages can be in several.
   * @returns Returns what happened to each.
   */
  public async moveMany(
    messages: ReadonlyArray<MailMessageSummary>,
    destination: MailFolderId,
    source?: MailFolderId,
  ): Promise<ReadonlyArray<BatchOutcome>> {
    return this.eachOf(messages, async (message: MailMessageSummary): Promise<MailMessageId> =>
      this.move(message, destination, source),
    );
  }

  /**
   * Moves messages in or out of Junk and tells the service why, so its own filter learns. By
   * default the move alone says it, as Gmail's Spam does.
   * @param messages The messages.
   * @param _report What the user says they are.
   * @param destination The folder they go to.
   * @param source The folder they are listed in, where messages can be in several.
   * @returns Returns what happened to each.
   */
  public async reportMany(
    messages: ReadonlyArray<MailMessageSummary>,
    _report: MailReport,
    destination: MailFolderId,
    source?: MailFolderId,
  ): Promise<ReadonlyArray<BatchOutcome>> {
    return this.moveMany(messages, destination, source);
  }

  /** Archives many messages; providers that can batch override this. */
  public async archiveMany(messages: ReadonlyArray<MailMessageSummary>): Promise<ReadonlyArray<BatchOutcome>> {
    return this.eachOf(messages, async (message: MailMessageSummary): Promise<MailMessageId> => this.archive(message));
  }

  /** Marks many messages read or unread; providers that can batch override this. */
  public async setReadMany(
    messages: ReadonlyArray<MailMessageSummary>,
    isRead: boolean,
  ): Promise<ReadonlyArray<BatchOutcome>> {
    return this.eachOf(messages, async (message: MailMessageSummary): Promise<MailMessageId> => {
      await this.setRead(message, isRead);
      return message.id;
    });
  }

  /** Flags many messages or takes their flags off; providers that can batch override this. */
  public async setFlaggedMany(
    messages: ReadonlyArray<MailMessageSummary>,
    isFlagged: boolean,
  ): Promise<ReadonlyArray<BatchOutcome>> {
    return this.eachOf(messages, async (message: MailMessageSummary): Promise<MailMessageId> => {
      await this.setFlagged(message, isFlagged);
      return message.id;
    });
  }

  // One request per message, each failure kept to that message.
  protected async eachOf(
    messages: ReadonlyArray<MailMessageSummary>,
    change: MessageChange,
  ): Promise<ReadonlyArray<BatchOutcome>> {
    const outcomes: Array<BatchOutcome> = [];
    for (const message of messages) {
      try {
        outcomes.push({ message, newId: await change(message) });
      } catch (error: unknown) {
        // A lost connection is no answer about this message: the whole batch waits for it.
        if (error instanceof NetworkError) {
          throw error;
        }
        outcomes.push({ message, newId: undefined });
      }
    }
    return outcomes;
  }

  /**
   * Puts a label on a message, or takes it off, where messages carry labels.
   * @param _message The message.
   * @param _label The label.
   * @param _isApplied Whether it should carry the label.
   * @throws MailUnsupportedError for providers whose messages are each in one folder.
   */
  public async setLabel(_message: MailMessageSummary, _label: MailFolderId, _isApplied: boolean): Promise<void> {
    await Promise.reject(new MailUnsupportedError('This account files each message in one folder.'));
  }

  public abstract setFlagged(message: MailMessageSummary, isFlagged: boolean): Promise<void>;

  /**
   * Makes a folder.
   * @param _name Its name, already checked.
   * @param _parent The folder it goes inside, or `undefined` for the top level.
   * @throws MailUnsupportedError for providers whose folders can't be changed.
   */
  public async createFolder(_name: string, _parent: MailFolder | undefined): Promise<void> {
    await Promise.reject(new MailUnsupportedError('This account’s folders can’t be changed from Orbit.'));
  }

  /**
   * Renames one of the user's own folders.
   * @param _folder The folder.
   * @param _name Its new name, already checked.
   */
  public async renameFolder(_folder: MailFolder, _name: string): Promise<void> {
    await Promise.reject(new MailUnsupportedError('This account’s folders can’t be changed from Orbit.'));
  }

  /**
   * Moves one of the user's own folders inside another, or to the top level.
   * @param _folder The folder.
   * @param _parent Where it goes, or `undefined` for the top level.
   */
  public async moveFolder(_folder: MailFolder, _parent: MailFolder | undefined): Promise<void> {
    await Promise.reject(new MailUnsupportedError('This account’s folders can’t be changed from Orbit.'));
  }

  /**
   * Deletes one of the user's own folders, with the folders inside it.
   * @param _folder The folder.
   */
  public async deleteFolder(_folder: MailFolder): Promise<void> {
    await Promise.reject(new MailUnsupportedError('This account’s folders can’t be changed from Orbit.'));
  }

  /**
   * Deletes a message for good. Moving to the Deleted folder is a `move`.
   * @param message The message.
   */
  public abstract deletePermanently(message: MailMessageSummary): Promise<void>;
}
