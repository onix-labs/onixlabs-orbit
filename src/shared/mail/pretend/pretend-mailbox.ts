import type { MailUnsubscribe } from '../mail-unsubscribe';
import { parseListUnsubscribe } from '../parse-list-unsubscribe';
import type { Account } from '../../accounts/account';
import { findMeetingLinks } from '../find-meeting-links';
import { htmlToText } from '../html-to-text';
import { isMailAttachmentId } from '../is-mail-attachment-id';
import { isMailFolderId } from '../is-mail-folder-id';
import { isMailMessageId } from '../is-mail-message-id';
import { isMailThreadId } from '../is-mail-thread-id';
import type { MailAttachment } from '../mail-attachment';
import type { MailAttachmentId } from '../mail-attachment-id';
import type { MailBody } from '../mail-body';
import { MailBodyKind } from '../mail-body-kind';
import type { MailFolder } from '../mail-folder';
import type { MailAddress } from '../mail-address';
import type { MailFolderId } from '../mail-folder-id';
import type { MailSearchFilters } from '../mail-search-filters';
import { MailFolderRole } from '../mail-folder-role';
import type { MailMessage } from '../mail-message';
import type { MailMessageId } from '../mail-message-id';
import type { MailMessageSummary } from '../mail-message-summary';
import type { MailThreadId } from '../mail-thread-id';
import { outgoingHtml } from '../outgoing-html';
import type { OutgoingMail } from '../outgoing-mail';
import { parseIcsUid } from '../parse-ics-uid';
import { pretendArrivals } from './pretend-arrivals';
import { pretendFiller } from './pretend-filler';
import type { PretendEntry } from './pretend-entry';
import type { PretendAttachment } from './pretend-attachment';
import type { PretendFile } from './pretend-file';
import { PretendFolderKey } from './pretend-folder-key';
import { PretendSendRefusedError } from './pretend-send-refused-error';
import { pretendSeed } from './pretend-seed';
import type { PretendSeedAttachment } from './pretend-seed-attachment';
import type { PretendSeedMessage } from './pretend-seed-message';

const folderNames: ReadonlyMap<PretendFolderKey, string> = new Map<PretendFolderKey, string>([
  [PretendFolderKey.Inbox, 'Inbox'],
  [PretendFolderKey.Drafts, 'Drafts'],
  [PretendFolderKey.Sent, 'Sent'],
  [PretendFolderKey.Archive, 'Archive'],
  [PretendFolderKey.Junk, 'Junk'],
  [PretendFolderKey.Trash, 'Deleted'],
  [PretendFolderKey.Receipts, 'Receipts'],
]);

const folderRoles: ReadonlyMap<PretendFolderKey, MailFolderRole> = new Map<PretendFolderKey, MailFolderRole>([
  [PretendFolderKey.Inbox, MailFolderRole.Inbox],
  [PretendFolderKey.Drafts, MailFolderRole.Drafts],
  [PretendFolderKey.Sent, MailFolderRole.Sent],
  [PretendFolderKey.Archive, MailFolderRole.Archive],
  [PretendFolderKey.Junk, MailFolderRole.Junk],
  [PretendFolderKey.Trash, MailFolderRole.Trash],
  [PretendFolderKey.Receipts, MailFolderRole.Other],
]);

function folderId(key: PretendFolderKey): MailFolderId {
  const id: string = `pretend-folder-${key}`;
  if (!isMailFolderId(id)) {
    throw new Error(`${id} is not a folder id.`);
  }
  return id;
}

function messageId(key: string): MailMessageId {
  const id: string = `pretend-message-${key}`;
  if (!isMailMessageId(id)) {
    throw new Error(`${id} is not a message id.`);
  }
  return id;
}

function threadId(key: string): MailThreadId {
  const id: string = `pretend-thread-${key}`;
  if (!isMailThreadId(id)) {
    throw new Error(`${id} is not a conversation id.`);
  }
  return id;
}

function attachmentId(index: number): MailAttachmentId {
  const id: string = `pretend-attachment-${String(index)}`;
  if (!isMailAttachmentId(id)) {
    throw new Error(`${id} is not an attachment id.`);
  }
  return id;
}

function previewOf(body: MailBody): string {
  const text: string = body.kind === MailBodyKind.Html ? htmlToText(body.content) : body.content;
  return text.replace(/\s+/g, ' ').trim().slice(0, 200);
}

/**
 * The pretend account's mailbox, in memory: folders, messages and attachments that behave like a
 * real account's (reading, flagging, moving, deleting, sending and drafts). Used by the main
 * process's pretend provider and by the renderer's preview, so both show the same inbox.
 */
export class PretendMailbox {
  private entries: Array<PretendEntry>;
  private readonly arrivals: Array<PretendSeedMessage> = [...pretendArrivals];
  private nextKey: number = 1;
  private nextAttachment: number = 1;
  /** Folders the user made, after the built-in ones. */
  private made: Array<{ readonly id: MailFolderId; name: string; parentId: MailFolderId | undefined }> = [];
  private nextFolder: number = 1;

  /**
   * @param account The account the mailbox belongs to.
   * @param now The time the seed's relative times count back from.
   * @param olderCount How many older messages to add below the seed, for trying a long mailbox.
   */
  public constructor(
    private readonly account: Account,
    now: Date,
    olderCount: number = 0,
  ) {
    this.entries = [...pretendSeed, ...pretendFiller(olderCount)].map((seed: PretendSeedMessage): PretendEntry =>
      this.entryFrom(seed, now),
    );
  }

  public folders(): ReadonlyArray<MailFolder> {
    const builtIn: ReadonlyArray<MailFolder> = [...folderNames.entries()].map(
      ([key, name]: [PretendFolderKey, string]): MailFolder =>
        this.folderOf(folderId(key), name, folderRoles.get(key) ?? MailFolderRole.Other, undefined),
    );
    return [
      ...builtIn,
      ...this.made.map(
        (made: { readonly id: MailFolderId; name: string; parentId: MailFolderId | undefined }): MailFolder =>
          this.folderOf(made.id, made.name, MailFolderRole.Other, made.parentId),
      ),
    ];
  }

  /**
   * Makes a folder of the user's own.
   * @param name Its name.
   * @param parentId The folder it goes inside, if any.
   * @returns Returns its id, or `undefined` when there is no such parent.
   */
  public createFolder(name: string, parentId: MailFolderId | undefined): MailFolderId | undefined {
    if (parentId !== undefined && !this.folders().some((folder: MailFolder): boolean => folder.id === parentId)) {
      return undefined;
    }
    const id: string = `pretend-folder-made-${String(this.nextFolder++)}`;
    if (!isMailFolderId(id)) {
      return undefined;
    }
    this.made.push({ id, name, parentId });
    return id;
  }

  public renameFolder(id: MailFolderId, name: string): boolean {
    const made: { readonly id: MailFolderId; name: string; parentId: MailFolderId | undefined } | undefined =
      this.made.find((candidate: { readonly id: MailFolderId }): boolean => candidate.id === id);
    if (made === undefined) {
      return false;
    }
    made.name = name;
    return true;
  }

  public moveFolder(id: MailFolderId, parentId: MailFolderId | undefined): boolean {
    const made: { readonly id: MailFolderId; name: string; parentId: MailFolderId | undefined } | undefined =
      this.made.find((candidate: { readonly id: MailFolderId }): boolean => candidate.id === id);
    if (made === undefined || (parentId !== undefined && this.familyOf(id).includes(parentId))) {
      return false;
    }
    made.parentId = parentId;
    return true;
  }

  /**
   * Deletes a folder of the user's own with the folders inside it; their messages go to Deleted.
   * @param id The folder.
   * @returns Returns `false` when there is no such folder of the user's.
   */
  public deleteFolder(id: MailFolderId): boolean {
    if (!this.made.some((candidate: { readonly id: MailFolderId }): boolean => candidate.id === id)) {
      return false;
    }
    const gone: ReadonlyArray<MailFolderId> = this.familyOf(id);
    const trash: MailFolderId = folderId(PretendFolderKey.Trash);
    for (const entry of this.entries) {
      if (gone.includes(entry.message.folderId)) {
        this.update(entry.message.id, (message: MailMessage): MailMessage => ({ ...message, folderId: trash }));
      }
    }
    this.made = this.made.filter((candidate: { readonly id: MailFolderId }): boolean => !gone.includes(candidate.id));
    return true;
  }

  // A folder and every folder inside it, at any depth.
  private familyOf(id: MailFolderId): ReadonlyArray<MailFolderId> {
    const family: Array<MailFolderId> = [id];
    // The list grows as it is walked, so folders found inside are walked in turn.
    for (const member of family) {
      for (const made of this.made) {
        if (made.parentId === member && !family.includes(made.id)) {
          family.push(made.id);
        }
      }
    }
    return family;
  }

  private folderOf(
    id: MailFolderId,
    name: string,
    role: MailFolderRole,
    parentId: MailFolderId | undefined,
  ): MailFolder {
    const inFolder: Array<PretendEntry> = this.entries.filter(
      (entry: PretendEntry): boolean => entry.message.folderId === id,
    );
    return {
      accountId: this.account.id,
      id,
      name,
      role,
      unreadCount: inFolder.filter((entry: PretendEntry): boolean => !entry.message.isRead).length,
      totalCount: inFolder.length,
      ...(parentId === undefined ? {} : { parentId }),
    };
  }

  public folderFor(role: MailFolderRole): MailFolderId | undefined {
    return this.folders().find((folder: MailFolder): boolean => folder.role === role)?.id;
  }

  public messages(folder: MailFolderId): ReadonlyArray<MailMessageSummary> {
    return this.sorted(this.entries.filter((entry: PretendEntry): boolean => entry.message.folderId === folder));
  }

  public allMessages(): ReadonlyArray<MailMessageSummary> {
    return this.sorted(this.entries);
  }

  public message(id: MailMessageId): MailMessage | undefined {
    return this.find(id)?.message;
  }

  public attachment(id: MailMessageId, attachment: MailAttachmentId): PretendFile | undefined {
    return this.find(id)?.files.find((file: PretendFile): boolean => file.id === attachment);
  }

  public setRead(id: MailMessageId, isRead: boolean): boolean {
    return this.update(id, (message: MailMessage): MailMessage => ({ ...message, isRead }));
  }

  public setFlagged(id: MailMessageId, isFlagged: boolean): boolean {
    return this.update(id, (message: MailMessage): MailMessage => ({ ...message, isFlagged }));
  }

  public move(id: MailMessageId, folder: MailFolderId): boolean {
    if (!this.folders().some((candidate: MailFolder): boolean => candidate.id === folder)) {
      return false;
    }
    return this.update(id, (message: MailMessage): MailMessage => ({ ...message, folderId: folder }));
  }

  /**
   * Deletes a message for good, wherever it is, as emptying Deleted or Junk does.
   * @param id The message.
   * @returns Returns `false` when there is no such message.
   */
  public deleteForGood(id: MailMessageId): boolean {
    const entry: PretendEntry | undefined = this.find(id);
    this.entries = this.entries.filter((candidate: PretendEntry): boolean => candidate !== entry);
    return entry !== undefined;
  }

  /**
   * Moves a message to Deleted, or deletes it for good when it is already there.
   * @param id The message.
   * @returns Returns `false` when there is no such message.
   */
  public delete(id: MailMessageId): boolean {
    const entry: PretendEntry | undefined = this.find(id);
    if (entry === undefined) {
      return false;
    }
    const trash: MailFolderId = folderId(PretendFolderKey.Trash);
    if (entry.message.folderId === trash) {
      this.entries = this.entries.filter((candidate: PretendEntry): boolean => candidate !== entry);
      return true;
    }
    return this.move(id, trash);
  }

  /**
   * Puts a sent message in Sent. Nothing leaves the computer.
   * @param mail What the user wrote.
   * @param now When it was sent.
   * @returns Returns the new message's id.
   * @throws PretendSendRefusedError when a recipient is at a `.invalid` domain, as a real service
   * refuses an address it can't deliver to.
   */
  public send(mail: OutgoingMail, now: Date, attachments: ReadonlyArray<PretendAttachment> = []): MailMessageId {
    const refused: MailAddress | undefined = [...mail.to, ...mail.cc, ...mail.bcc].find(
      (recipient: MailAddress): boolean => /\.invalid$/i.test(recipient.address),
    );
    if (refused !== undefined) {
      throw new PretendSendRefusedError(refused.address);
    }
    return this.store(mail, PretendFolderKey.Sent, now, attachments);
  }

  public saveDraft(mail: OutgoingMail, now: Date, attachments: ReadonlyArray<PretendAttachment> = []): MailMessageId {
    return this.store(mail, PretendFolderKey.Drafts, now, attachments);
  }

  /**
   * Deletes a draft for good.
   * @param id The draft.
   * @returns Returns `false` when there is no such draft.
   */
  public deleteDraft(id: MailMessageId): boolean {
    const drafts: MailFolderId = folderId(PretendFolderKey.Drafts);
    const before: number = this.entries.length;
    this.entries = this.entries.filter(
      (entry: PretendEntry): boolean => !(entry.message.id === id && entry.message.folderId === drafts),
    );
    return this.entries.length < before;
  }

  /**
   * Delivers the next waiting message to the inbox, as a sync would find it.
   * @param now When it arrives.
   * @returns Returns the message, or `undefined` when none is waiting.
   */
  public deliverNext(now: Date): MailMessageSummary | undefined {
    const seed: PretendSeedMessage | undefined = this.arrivals.shift();
    if (seed === undefined) {
      return undefined;
    }
    const entry: PretendEntry = this.entryFrom(seed, now);
    this.entries.push(entry);
    return this.summaryOf(entry.message);
  }

  public search(query: string, limit: number): ReadonlyArray<MailMessageSummary> {
    const words: Array<string> = query
      .toLowerCase()
      .split(/\s+/)
      .filter((word: string): boolean => word !== '');
    const matches: Array<PretendEntry> = this.entries.filter((entry: PretendEntry): boolean => {
      const message: MailMessage = entry.message;
      const haystack: string = [
        message.subject,
        message.from.name,
        message.from.address,
        message.body.kind === MailBodyKind.Html ? htmlToText(message.body.content) : message.body.content,
      ]
        .join(' ')
        .toLowerCase();
      return words.every((word: string): boolean => haystack.includes(word));
    });
    return this.sorted(matches).slice(0, limit);
  }

  /**
   * Searches every message the pretend account has, as a service's own search does: words in the
   * subject, sender or text, and the filters.
   * @param query The words.
   * @param filters The filters.
   * @param folder One folder, or every folder.
   * @param limit How many, at most.
   * @returns Returns the messages, newest first.
   */
  public searchAll(
    query: string,
    filters: MailSearchFilters | undefined,
    folder: MailFolderId | undefined,
    limit: number,
  ): ReadonlyArray<MailMessageSummary> {
    const words: ReadonlyArray<string> = query
      .toLowerCase()
      .split(/\s+/)
      .filter((word: string): boolean => word !== '');
    const matches: Array<PretendEntry> = this.entries.filter((entry: PretendEntry): boolean => {
      const message: MailMessage = entry.message;
      const text: string = [
        message.subject,
        message.from.name,
        message.from.address,
        message.body.kind === MailBodyKind.Html ? htmlToText(message.body.content) : message.body.content,
      ]
        .join(' ')
        .toLowerCase();
      const sender: string = `${message.from.name} ${message.from.address}`.toLowerCase();
      const recipients: string = message.to
        .map((address: MailAddress): string => `${address.name} ${address.address}`)
        .join(' ')
        .toLowerCase();
      const day: string = message.receivedAt.slice(0, 10);
      return (
        (folder === undefined || message.folderId === folder) &&
        words.every((word: string): boolean => text.includes(word)) &&
        (filters?.from === undefined || sender.includes(filters.from.toLowerCase().trim())) &&
        (filters?.to === undefined || recipients.includes(filters.to.toLowerCase().trim())) &&
        (filters?.hasAttachment !== true || message.hasAttachments) &&
        (filters?.isUnread !== true || !message.isRead) &&
        (filters?.isFlagged !== true || message.isFlagged) &&
        (filters?.after === undefined || day >= filters.after) &&
        (filters?.before === undefined || day < filters.before)
      );
    });
    return this.sorted(matches).slice(0, limit);
  }

  private store(
    mail: OutgoingMail,
    folder: PretendFolderKey,
    now: Date,
    attachments: ReadonlyArray<PretendAttachment>,
  ): MailMessageId {
    const files: Array<PretendFile> = attachments.map((attachment: PretendAttachment): PretendFile => ({
      id: attachmentId(this.nextAttachment++),
      name: attachment.name,
      contentType: attachment.contentType,
      content: '',
      bytes: attachment.bytes,
      contentId: attachment.contentId,
    }));
    const key: string = `${folder}-${String(this.nextKey++)}`;
    const original: MailMessage | undefined = mail.original === undefined ? undefined : this.message(mail.original);
    const body: MailBody = {
      kind: MailBodyKind.Html,
      content: outgoingHtml(mail),
    };
    const message: MailMessage = {
      accountId: this.account.id,
      id: messageId(key),
      folderId: folderId(folder),
      threadId: original?.threadId ?? threadId(key),
      from: { name: this.account.displayName, address: this.account.email },
      to: mail.to,
      cc: mail.cc,
      replyTo: [],
      subject: mail.subject,
      preview: previewOf(body),
      receivedAt: now.toISOString(),
      isRead: true,
      isFlagged: false,
      hasAttachments: files.some((file: PretendFile): boolean => file.contentId === undefined),
      body,
      attachments: files.map((file: PretendFile): MailAttachment => ({
        id: file.id,
        name: file.name,
        contentType: file.contentType,
        size: file.bytes?.byteLength ?? 0,
        isInline: file.contentId !== undefined,
      })),
      meetingLinks: findMeetingLinks(body.content),
      invitationUid: undefined,
      remoteImagesAllowed: false,
    };
    // A draft that is sent, or saved again, replaces the one it came from.
    this.entries = this.entries.filter(
      (entry: PretendEntry): boolean =>
        !(entry.message.folderId === folderId(PretendFolderKey.Drafts) && entry.message.id === mail.original),
    );
    this.entries.push({ message, files });
    return message.id;
  }

  private entryFrom(seed: PretendSeedMessage, now: Date): PretendEntry {
    const files: Array<PretendFile> = seed.attachments.map((attachment: PretendSeedAttachment): PretendFile => ({
      id: attachmentId(this.nextAttachment++),
      name: attachment.name,
      contentType: attachment.contentType,
      content: attachment.content,
      ...(attachment.base64 === undefined
        ? {}
        : {
            bytes: Uint8Array.from(atob(attachment.base64), (character: string): number => character.charCodeAt(0)),
          }),
      ...(attachment.contentId === undefined ? {} : { contentId: attachment.contentId }),
    }));
    const invitation: PretendFile | undefined = files.find(
      (file: PretendFile): boolean => file.contentType === 'text/calendar' || file.name.toLowerCase().endsWith('.ics'),
    );
    const message: MailMessage = {
      accountId: this.account.id,
      id: messageId(seed.key),
      folderId: folderId(seed.folder),
      threadId: threadId(seed.thread),
      from: seed.from,
      to: seed.to,
      cc: seed.cc,
      replyTo: [],
      subject: seed.subject,
      preview: previewOf(seed.body),
      receivedAt: new Date(now.getTime() - seed.minutesAgo * 60_000).toISOString(),
      isRead: seed.isRead,
      isFlagged: seed.isFlagged,
      hasAttachments: files.some((file: PretendFile): boolean => file.contentId === undefined),
      ...(seed.category === undefined ? {} : { category: seed.category }),
      body: seed.body,
      attachments: files.map((file: PretendFile): MailAttachment => ({
        id: file.id,
        name: file.name,
        contentType: file.contentType,
        size: file.bytes?.length ?? new TextEncoder().encode(file.content).length,
        isInline: file.contentId !== undefined,
        ...(file.contentId === undefined ? {} : { contentId: file.contentId }),
      })),
      meetingLinks: findMeetingLinks(seed.body.content),
      invitationUid: invitation === undefined ? undefined : parseIcsUid(invitation.content),
      remoteImagesAllowed: false,
      ...this.unsubscribeOf(seed),
    };
    return { message, files };
  }

  private unsubscribeOf(seed: PretendSeedMessage): { readonly unsubscribe?: MailUnsubscribe } {
    const unsubscribe: MailUnsubscribe | undefined =
      seed.listUnsubscribe === undefined ? undefined : parseListUnsubscribe(...seed.listUnsubscribe);
    return unsubscribe === undefined ? {} : { unsubscribe };
  }

  private find(id: MailMessageId): PretendEntry | undefined {
    return this.entries.find((entry: PretendEntry): boolean => entry.message.id === id);
  }

  private update(id: MailMessageId, change: (message: MailMessage) => MailMessage): boolean {
    const entry: PretendEntry | undefined = this.find(id);
    if (entry === undefined) {
      return false;
    }
    this.entries = this.entries.map((candidate: PretendEntry): PretendEntry =>
      candidate === entry ? { message: change(candidate.message), files: candidate.files } : candidate,
    );
    return true;
  }

  private sorted(entries: ReadonlyArray<PretendEntry>): ReadonlyArray<MailMessageSummary> {
    return entries
      .map((entry: PretendEntry): MailMessageSummary => this.summaryOf(entry.message))
      .sort((a: MailMessageSummary, b: MailMessageSummary): number => b.receivedAt.localeCompare(a.receivedAt));
  }

  private summaryOf(message: MailMessage): MailMessageSummary {
    return {
      accountId: message.accountId,
      id: message.id,
      folderId: message.folderId,
      threadId: message.threadId,
      from: message.from,
      to: message.to,
      subject: message.subject,
      preview: message.preview,
      receivedAt: message.receivedAt,
      isRead: message.isRead,
      isFlagged: message.isFlagged,
      hasAttachments: message.hasAttachments,
      ...(message.category === undefined ? {} : { category: message.category }),
    };
  }
}
