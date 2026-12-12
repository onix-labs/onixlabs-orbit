import { NetworkError } from '../../net/network-error';
import { MailBodyKind } from '@shared/mail/mail-body-kind';
import type { MailAddress } from '@shared/mail/mail-address';
import { pretendAccount } from '@shared/accounts/pretend-account';
import { ComposeMode } from '@shared/mail/compose-mode';
import type { MailAttachmentId } from '@shared/mail/mail-attachment-id';
import type { MailFolder } from '@shared/mail/mail-folder';
import type { MailFolderId } from '@shared/mail/mail-folder-id';
import type { MailSearchFilters } from '@shared/mail/mail-search-filters';
import { MailFolderRole } from '@shared/mail/mail-folder-role';
import type { MailMessage } from '@shared/mail/mail-message';
import type { MailMessageId } from '@shared/mail/mail-message-id';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import type { OutgoingMail } from '@shared/mail/outgoing-mail';
import type { PretendFile } from '@shared/mail/pretend/pretend-file';
import type { PretendMailbox } from '@shared/mail/pretend/pretend-mailbox';

import type { OutgoingAttachment } from '../compose/outgoing-attachment';
import type { CalendarMessage } from '../cross-part/calendar-message';
import { MailNotFoundError } from '../errors/mail-not-found-error';
import type { AttachmentContent } from '../providers/attachment-content';
import type { FetchedMessage } from '../providers/fetched-message';
import type { FolderSyncPage } from '../providers/folder-sync-page';
import type { OlderPage } from '../providers/older-page';
import type { SearchHits } from '../providers/search-hits';
import { MailProvider } from '../providers/mail-provider';

/** Messages in one page, as the services give them. */
const pageSize: number = 50;

/**
 * {@link MailProvider} over the pretend mailbox. Each sync of the inbox after the first delivers one
 * waiting message, so new mail arrives without a real account. Nothing ever leaves the computer.
 */
export class PretendMailProvider extends MailProvider {
  private inboxSyncs: number = 0;

  /**
   * @param mailbox The pretend mailbox.
   * @param now The time.
   * @param isOffline Whether to behave as if the connection were gone, for trying Orbit offline.
   */
  public constructor(
    private readonly mailbox: PretendMailbox,
    private readonly now: () => number,
    private readonly isOffline: () => boolean = (): boolean => false,
  ) {
    super();
  }

  // As a service would with no connection: nothing gets through.
  private connect(): void {
    if (this.isOffline()) {
      throw new NetworkError('The pretend inbox is offline.', false);
    }
  }

  public async listFolders(): Promise<ReadonlyArray<MailFolder>> {
    this.connect();
    return Promise.resolve(this.mailbox.folders());
  }

  public override async createFolder(name: string, parent: MailFolder | undefined): Promise<void> {
    this.connect();
    if (this.mailbox.createFolder(name, parent?.id) === undefined) {
      throw new MailNotFoundError('There is no such folder.');
    }
    return Promise.resolve();
  }

  public override async renameFolder(folder: MailFolder, name: string): Promise<void> {
    this.connect();
    if (!this.mailbox.renameFolder(folder.id, name)) {
      throw new MailNotFoundError('There is no such folder.');
    }
    return Promise.resolve();
  }

  public override async moveFolder(folder: MailFolder, parent: MailFolder | undefined): Promise<void> {
    this.connect();
    if (!this.mailbox.moveFolder(folder.id, parent?.id)) {
      throw new MailNotFoundError('There is no such folder.');
    }
    return Promise.resolve();
  }

  public override async deleteFolder(folder: MailFolder): Promise<void> {
    this.connect();
    if (!this.mailbox.deleteFolder(folder.id)) {
      throw new MailNotFoundError('There is no such folder.');
    }
    return Promise.resolve();
  }

  public async syncFolder(folder: MailFolder, _cursor: string | undefined): Promise<FolderSyncPage> {
    this.connect();
    if (folder.role === MailFolderRole.Inbox && this.inboxSyncs++ > 0) {
      this.mailbox.deliverNext(new Date(this.now()));
    }
    // The newest page, as a service's first sync gives; older mail is fetched as the user scrolls.
    return Promise.resolve({
      changed: this.mailbox.messages(folder.id).slice(0, pageSize),
      removed: [],
      replacesAll: true,
      cursor: 'pretend',
      hasMore: false,
    });
  }

  public async fetchOlder(
    folder: MailFolder,
    cursor: string | undefined,
    before: string | undefined,
  ): Promise<OlderPage> {
    this.connect();
    const from: string | undefined = cursor ?? before;
    const older: ReadonlyArray<MailMessageSummary> = this.mailbox
      .messages(folder.id)
      .filter((message: MailMessageSummary): boolean => from === undefined || message.receivedAt < from);
    const page: ReadonlyArray<MailMessageSummary> = older.slice(0, pageSize);
    return Promise.resolve({
      messages: page,
      cursor: older.length > pageSize ? page[page.length - 1]?.receivedAt : undefined,
    });
  }

  public async searchServer(
    query: string,
    filters: MailSearchFilters | undefined,
    folder: MailFolder | undefined,
    limit: number,
  ): Promise<SearchHits> {
    this.connect();
    return Promise.resolve({ messages: this.mailbox.searchAll(query, filters, folder?.id, limit) });
  }

  public async getMessage(summary: MailMessageSummary): Promise<FetchedMessage> {
    this.connect();
    const message: MailMessage = this.find(summary.id);
    return Promise.resolve({
      summary,
      cc: message.cc,
      replyTo: message.replyTo,
      body: message.body,
      attachments: message.attachments,
      ...(message.unsubscribe === undefined ? {} : { unsubscribe: message.unsubscribe }),
    });
  }

  public override async getSource(message: MailMessageSummary): Promise<string> {
    this.connect();
    const full: MailMessage | undefined = this.mailbox.message(message.id);
    if (full === undefined) {
      throw new MailNotFoundError('There is no such message.');
    }
    const address: (who: MailAddress) => string = (who: MailAddress): string =>
      who.name === '' ? who.address : `"${who.name}" <${who.address}>`;
    return Promise.resolve(
      [
        `From: ${address(full.from)}`,
        `To: ${full.to.map(address).join(', ')}`,
        `Subject: ${full.subject}`,
        `Date: ${new Date(full.receivedAt).toUTCString()}`,
        `Message-ID: <${full.id}@orbit.example>`,
        'MIME-Version: 1.0',
        `Content-Type: ${full.body.kind === MailBodyKind.Html ? 'text/html' : 'text/plain'}; charset=utf-8`,
        '',
        full.body.content,
      ].join('\r\n'),
    );
  }

  public async getAttachment(messageId: MailMessageId, attachmentId: MailAttachmentId): Promise<AttachmentContent> {
    this.connect();
    const file: PretendFile | undefined = this.mailbox.attachment(messageId, attachmentId);
    if (file === undefined) {
      throw new MailNotFoundError('There is no such attachment.');
    }
    return Promise.resolve({
      name: file.name,
      contentType: file.contentType,
      bytes: file.bytes ?? new TextEncoder().encode(file.content),
    });
  }

  public async send(
    mail: OutgoingMail,
    _original: MailMessageSummary | undefined,
    attachments: ReadonlyArray<OutgoingAttachment> = [],
  ): Promise<void> {
    this.connect();
    this.mailbox.send(mail, new Date(this.now()), attachments);
    await Promise.resolve();
  }

  public async sendCalendarMessage(message: CalendarMessage): Promise<void> {
    // The pretend inbox keeps only text, so the message lands in Sent as its note.
    this.mailbox.send(
      {
        accountId: pretendAccount.id,
        mode: ComposeMode.New,
        to: message.to,
        cc: [],
        bcc: [],
        subject: message.subject,
        body: message.text,
      },
      new Date(this.now()),
    );
    await Promise.resolve();
  }

  public async saveDraft(
    mail: OutgoingMail,
    _original: MailMessageSummary | undefined,
    attachments: ReadonlyArray<OutgoingAttachment> = [],
  ): Promise<MailMessageId> {
    this.connect();
    return Promise.resolve(this.mailbox.saveDraft(mail, new Date(this.now()), attachments));
  }

  public async updateDraft(
    draftId: MailMessageId,
    mail: OutgoingMail,
    _original: MailMessageSummary | undefined,
    attachments: ReadonlyArray<OutgoingAttachment> = [],
  ): Promise<MailMessageId> {
    this.connect();
    this.mailbox.deleteDraft(draftId);
    return Promise.resolve(this.mailbox.saveDraft(mail, new Date(this.now()), attachments));
  }

  public async deleteDraft(draftId: MailMessageId): Promise<void> {
    this.connect();
    this.mailbox.deleteDraft(draftId);
    await Promise.resolve();
  }

  public async move(message: MailMessageSummary, destination: MailFolderId): Promise<MailMessageId> {
    this.connect();
    if (!this.mailbox.move(message.id, destination)) {
      throw new MailNotFoundError('There is no such message or folder.');
    }
    return Promise.resolve(message.id);
  }

  public async archive(message: MailMessageSummary): Promise<MailMessageId> {
    this.connect();
    const archive: MailFolderId | undefined = this.mailbox.folderFor(MailFolderRole.Archive);
    if (archive === undefined) {
      throw new MailNotFoundError('There is no archive folder.');
    }
    return this.move(message, archive);
  }

  public async setRead(message: MailMessageSummary, isRead: boolean): Promise<void> {
    this.connect();
    this.mailbox.setRead(message.id, isRead);
    await Promise.resolve();
  }

  public async setFlagged(message: MailMessageSummary, isFlagged: boolean): Promise<void> {
    this.connect();
    this.mailbox.setFlagged(message.id, isFlagged);
    await Promise.resolve();
  }

  public async deletePermanently(message: MailMessageSummary): Promise<void> {
    this.connect();
    const trash: MailFolderId | undefined = this.mailbox.folderFor(MailFolderRole.Trash);
    // The pretend mailbox deletes for good only from Deleted, so move it there first.
    if (trash !== undefined && message.folderId !== trash) {
      this.mailbox.move(message.id, trash);
    }
    this.mailbox.delete(message.id);
    await Promise.resolve();
  }

  private find(id: MailMessageId): MailMessage {
    const message: MailMessage | undefined = this.mailbox.message(id);
    if (message === undefined) {
      throw new MailNotFoundError('There is no such message.');
    }
    return message;
  }
}
