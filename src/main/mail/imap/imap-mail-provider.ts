import type { Account } from '@shared/accounts/account';
import { ComposeMode } from '@shared/mail/compose-mode';
import { isMailAttachmentId } from '@shared/mail/is-mail-attachment-id';
import type { MailAddress } from '@shared/mail/mail-address';
import type { MailAttachment } from '@shared/mail/mail-attachment';
import type { MailAttachmentId } from '@shared/mail/mail-attachment-id';
import type { MailFolder } from '@shared/mail/mail-folder';
import type { MailFolderId } from '@shared/mail/mail-folder-id';
import { MailFolderRole } from '@shared/mail/mail-folder-role';
import type { MailMessageId } from '@shared/mail/mail-message-id';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import type { MailSearchFilters } from '@shared/mail/mail-search-filters';
import { outgoingHtml } from '@shared/mail/outgoing-html';
import type { OutgoingMail } from '@shared/mail/outgoing-mail';
import { outgoingText } from '@shared/mail/outgoing-text';
import { renderMailMarkdown } from '@shared/mail/render-mail-markdown';
import { randomBytes } from 'node:crypto';

import { NetworkError } from '../../net/network-error';
import { buildMimeMessage } from '../compose/build-mime-message';
import type { MimeMessageInput } from '../compose/mime-message-input';
import type { OutgoingAttachment } from '../compose/outgoing-attachment';
import type { CalendarMessage } from '../cross-part/calendar-message';
import { MailNotFoundError } from '../errors/mail-not-found-error';
import { MailUnsupportedError } from '../errors/mail-unsupported-error';
import type { AttachmentContent } from '../providers/attachment-content';
import type { BatchOutcome } from '../providers/batch-outcome';
import type { FetchedMessage } from '../providers/fetched-message';
import type { FolderSyncPage } from '../providers/folder-sync-page';
import type { InlinePart } from '../providers/inline-part';
import { inlinePictureLimits } from '../providers/inline-picture-limits';
import { MailProvider } from '../providers/mail-provider';
import { MailReport } from '../providers/mail-report';
import type { OlderPage } from '../providers/older-page';
import type { SearchHits } from '../providers/search-hits';
import type { ImapFolderState } from './imap-folder-state';
import { imapFolderId, imapFolderPath, imapMessageAddress, imapMessageId, imapThreadId } from './imap-ids';
import type { ImapItem } from './imap-item';
import type { ImapLink } from './imap-link';
import type { ImapMark } from './imap-mark';
import type { ImapListing } from './imap-listing';
import type { ImapMailbox } from './imap-mailbox';
import type { ImapMessageAddress } from './imap-message-address';
import type { ImapSearch } from './imap-search';
import { parseRawMessage } from './parse-raw-message';
import type { ParsedMail } from './parsed-mail';
import type { ParsedPart } from './parsed-part';
import { previewOfHead } from './preview-of-head';

/** How many of a folder's newest messages each sync lists. */
const pageSize: number = 50;
/** The largest message Orbit opens; a server can't make it read more. */
const largestMessage: number = 30 * 1024 * 1024;
/** How long a folder's UIDVALIDITY is taken as known before it is asked again. */
const validityLifetime: number = 60_000;
/** Even with nothing new, a folder is listed again this often, for flags changed elsewhere. */
const relistEvery: number = 15 * 60_000;
/** The most folders one search of every folder looks in. */
const mostSearchedFolders: number = 20;

const seen: string = '\\Seen';
const junkKeyword: string = '$Junk';
const notJunkKeyword: string = '$NotJunk';
const phishingKeyword: string = '$Phishing';
const flagged: string = '\\Flagged';

const roleOfUse: ReadonlyMap<string, MailFolderRole> = new Map<string, MailFolderRole>([
  ['\\Inbox', MailFolderRole.Inbox],
  ['\\Sent', MailFolderRole.Sent],
  ['\\Drafts', MailFolderRole.Drafts],
  ['\\Trash', MailFolderRole.Trash],
  ['\\Junk', MailFolderRole.Junk],
  ['\\Archive', MailFolderRole.Archive],
]);
/** Views of other folders, not folders of their own: listing them would show each message twice. */
const hiddenUses: ReadonlySet<string> = new Set<string>(['\\All', '\\Flagged', '\\Important']);

function rootOf(item: ImapItem, path: string): string {
  const first: string | undefined = item.references.split(/\s+/).find((part: string): boolean => part !== '');
  return first ?? item.inReplyTo ?? item.messageId ?? `${path}:${String(item.uid)}`;
}

function uniqueAddresses(addresses: ReadonlyArray<MailAddress>): ReadonlyArray<string> {
  return [...new Set(addresses.map((address: MailAddress): string => address.address.trim().toLowerCase()))].filter(
    (address: string): boolean => address !== '',
  );
}

function dayAfter(day: string): Date {
  const date: Date = new Date(`${day.slice(0, 10)}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date;
}

/**
 * {@link MailProvider} for any mail server over IMAP and SMTP: iCloud, Fastmail, Yahoo, a work or
 * web-host mailbox. Each message is in one folder; its id is its mailbox, UIDVALIDITY and UID. What
 * the server sends is bounded and parsed, never trusted.
 */
export class ImapMailProvider extends MailProvider {
  private linking: Promise<ImapLink> | undefined = undefined;
  private paths: ReadonlyMap<MailFolderRole, string> = new Map<MailFolderRole, string>();
  private readonly validities: Map<string, { readonly value: string; readonly at: number }> = new Map<
    string,
    { readonly value: string; readonly at: number }
  >();
  private lastParsed: { readonly id: MailMessageId; readonly mail: ParsedMail } | undefined = undefined;
  private stopWatching: (() => void) | undefined = undefined;

  public constructor(
    private readonly account: Account,
    private readonly open: () => Promise<ImapLink>,
    private readonly now: () => number,
    private readonly onInboxChanged?: (() => void) | undefined,
  ) {
    super();
  }

  public override async close(): Promise<void> {
    this.stopWatching?.();
    this.stopWatching = undefined;
    const linking: Promise<ImapLink> | undefined = this.linking;
    this.linking = undefined;
    if (linking !== undefined) {
      await (await linking.catch((): undefined => undefined))?.session.close();
    }
  }

  public async listFolders(): Promise<ReadonlyArray<MailFolder>> {
    const { session } = await this.link();
    const mailboxes: ReadonlyArray<ImapMailbox> = await session.mailboxes();
    const shown: ReadonlyArray<ImapMailbox> = mailboxes.filter(
      (mailbox: ImapMailbox): boolean =>
        !mailbox.isContainerOnly && (mailbox.specialUse === undefined || !hiddenUses.has(mailbox.specialUse)),
    );
    const shownPaths: ReadonlySet<string> = new Set<string>(shown.map((mailbox: ImapMailbox): string => mailbox.path));
    const paths: Map<MailFolderRole, string> = new Map<MailFolderRole, string>();
    const folders: ReadonlyArray<MailFolder> = shown.map((mailbox: ImapMailbox): MailFolder => {
      const role: MailFolderRole = this.roleOf(mailbox);
      if (role !== MailFolderRole.Other && !paths.has(role)) {
        paths.set(role, mailbox.path);
      }
      return {
        accountId: this.account.id,
        id: imapFolderId(mailbox.path),
        name: role === MailFolderRole.Inbox ? 'Inbox' : mailbox.name.slice(0, 256),
        role,
        unreadCount: mailbox.unseen,
        totalCount: mailbox.messages,
        ...(mailbox.parentPath !== '' && shownPaths.has(mailbox.parentPath)
          ? { parentId: imapFolderId(mailbox.parentPath) }
          : {}),
      };
    });
    this.paths = paths;
    return folders;
  }

  // A folder whose state is as the cursor says has nothing new: one STATUS, no listing.
  public async syncFolder(folder: MailFolder, cursor: string | undefined): Promise<FolderSyncPage> {
    const { session } = await this.link();
    const path: string = imapFolderPath(folder.id);
    const state: ImapFolderState = await session.state(path);
    this.validities.set(path, { value: state.uidValidity, at: this.now() });
    const next: string = [
      state.uidValidity,
      String(state.uidNext),
      String(state.messages),
      state.highestModseq ?? '',
      String(Math.floor(this.now() / relistEvery)),
    ].join(':');
    if (cursor === next) {
      return { changed: [], removed: [], replacesAll: false, cursor, hasMore: false };
    }
    const listing: ImapListing = await session.newest(path, pageSize);
    return {
      changed: await this.summariesOf(folder.id, path, listing),
      removed: [],
      replacesAll: true,
      cursor: next,
      hasMore: false,
    };
  }

  public async fetchOlder(
    folder: MailFolder,
    cursor: string | undefined,
    before: string | undefined,
  ): Promise<OlderPage> {
    const { session } = await this.link();
    const path: string = imapFolderPath(folder.id);
    let listing: ImapListing;
    if (cursor !== undefined && /^\d{1,10}$/.test(cursor)) {
      listing = await session.newest(path, pageSize, Number(cursor));
    } else if (before === undefined) {
      listing = await session.newest(path, pageSize);
    } else {
      // IMAP searches by day: everything up to that day, then only what is older than kept.
      const found: ImapListing = await session.search(path, { before: dayAfter(before) }, pageSize * 4);
      listing = {
        uidValidity: found.uidValidity,
        items: found.items.filter((item: ImapItem): boolean => item.receivedAt < before).slice(0, pageSize),
      };
    }
    const lowest: number | undefined = listing.items.reduce<number | undefined>(
      (low: number | undefined, item: ImapItem): number => (low === undefined ? item.uid : Math.min(low, item.uid)),
      undefined,
    );
    return {
      messages: await this.summariesOf(folder.id, path, listing),
      cursor: lowest === undefined || lowest <= 1 ? undefined : String(lowest),
    };
  }

  public async searchServer(
    query: string,
    filters: MailSearchFilters | undefined,
    folder: MailFolder | undefined,
    limit: number,
  ): Promise<SearchHits> {
    const { session } = await this.link();
    const search: ImapSearch = {
      text: query.trim() === '' ? undefined : query.trim().slice(0, 500),
      from: filters?.from,
      to: filters?.to,
      isUnread: filters?.isUnread,
      isFlagged: filters?.isFlagged,
      since: filters?.after === undefined ? undefined : new Date(`${filters.after}T00:00:00Z`),
      before: filters?.before === undefined ? undefined : new Date(`${filters.before}T00:00:00Z`),
    };
    const folders: ReadonlyArray<MailFolder> =
      folder === undefined
        ? (await this.listFolders())
            .filter(
              (each: MailFolder): boolean => each.role !== MailFolderRole.Trash && each.role !== MailFolderRole.Junk,
            )
            .slice(0, mostSearchedFolders)
        : [folder];
    const messages: Array<MailMessageSummary> = [];
    for (const each of folders) {
      if (messages.length >= limit) {
        break;
      }
      const path: string = imapFolderPath(each.id);
      const found: ImapListing = await session.search(path, search, limit - messages.length);
      const items: ReadonlyArray<ImapItem> =
        filters?.hasAttachment === true
          ? found.items.filter((item: ImapItem): boolean => item.hasAttachments)
          : found.items;
      messages.push(...(await this.summariesOf(each.id, path, { uidValidity: found.uidValidity, items })));
    }
    return { messages: messages.slice(0, limit) };
  }

  public async getMessage(summary: MailMessageSummary): Promise<FetchedMessage> {
    const mail: ParsedMail = await this.parsed(summary.id);
    return {
      summary,
      cc: mail.cc,
      replyTo: mail.replyTo,
      body: mail.body,
      attachments: mail.parts.flatMap((part: ParsedPart, index: number): ReadonlyArray<MailAttachment> => {
        const id: string = String(index);
        return isMailAttachmentId(id)
          ? [
              {
                id,
                name: part.name,
                contentType: part.contentType,
                size: part.content.length,
                isInline: part.isInline && part.contentId !== undefined,
                ...(part.contentId === undefined ? {} : { contentId: part.contentId }),
              },
            ]
          : [];
      }),
      unsubscribe: mail.unsubscribe,
    };
  }

  public async getAttachment(messageId: MailMessageId, attachmentId: MailAttachmentId): Promise<AttachmentContent> {
    const mail: ParsedMail = await this.parsed(messageId);
    const part: ParsedPart | undefined = /^\d{1,4}$/.test(attachmentId) ? mail.parts[Number(attachmentId)] : undefined;
    if (part === undefined) {
      throw new MailNotFoundError('That attachment is not in the message any more.');
    }
    return { name: part.name, contentType: part.contentType, bytes: part.content };
  }

  // One download of the message serves its body and every picture in it.
  public override async inlineParts(
    message: MailMessageSummary,
    _attachments?: ReadonlyArray<MailAttachment>,
  ): Promise<ReadonlyArray<InlinePart>> {
    const mail: ParsedMail = await this.parsed(message.id);
    return mail.parts
      .filter(
        (part: ParsedPart): boolean =>
          part.contentId !== undefined && part.content.length <= inlinePictureLimits.eachBytes,
      )
      .slice(0, inlinePictureLimits.count)
      .flatMap((part: ParsedPart): ReadonlyArray<InlinePart> =>
        part.contentId === undefined ? [] : [{ contentId: part.contentId, bytes: part.content }],
      );
  }

  public override async getSource(message: MailMessageSummary): Promise<string> {
    return Buffer.from(await this.sourceOf(message.id)).toString('utf8');
  }

  public async send(
    mail: OutgoingMail,
    original: MailMessageSummary | undefined,
    attachments: ReadonlyArray<OutgoingAttachment> = [],
  ): Promise<void> {
    const { session, smtp } = await this.link();
    const input: MimeMessageInput = await this.compose(mail, original, attachments);
    // Bcc goes in the envelope only; the copy kept in Sent shows it to the user alone.
    await smtp.send(
      this.account.email,
      uniqueAddresses([...mail.to, ...mail.cc, ...mail.bcc]),
      buildMimeMessage({ ...input, bcc: [] }),
    );
    const sent: string | undefined = await this.pathFor(MailFolderRole.Sent);
    if (sent !== undefined) {
      try {
        await session.append(sent, Buffer.from(buildMimeMessage(input), 'utf8'), [seen]);
      } catch (error: unknown) {
        // It went: a copy that couldn't be kept is no reason to send it again.
        if (error instanceof NetworkError) {
          return;
        }
      }
    }
  }

  public async sendCalendarMessage(message: CalendarMessage): Promise<void> {
    const { smtp } = await this.link();
    const raw: string = buildMimeMessage({
      from: this.from(),
      to: message.to,
      cc: [],
      bcc: [],
      subject: message.subject,
      text: message.text,
      html: renderMailMarkdown(message.text),
      date: new Date(this.now()),
      calendarReply: message.ics,
      calendarMethod: message.method,
      messageId: this.newMessageId(),
      boundary: this.boundary(),
    });
    await smtp.send(this.account.email, uniqueAddresses(message.to), raw);
  }

  public async saveDraft(
    mail: OutgoingMail,
    original: MailMessageSummary | undefined,
    attachments: ReadonlyArray<OutgoingAttachment> = [],
  ): Promise<MailMessageId> {
    const { session } = await this.link();
    const drafts: string | undefined = await this.pathFor(MailFolderRole.Drafts);
    if (drafts === undefined) {
      throw new MailUnsupportedError('This account has no Drafts folder.');
    }
    const input: MimeMessageInput = await this.compose(mail, original, attachments);
    const saved: { readonly uidValidity: string | undefined; readonly uid: number | undefined } = await session.append(
      drafts,
      Buffer.from(buildMimeMessage(input), 'utf8'),
      ['\\Draft', seen],
    );
    if (saved.uidValidity !== undefined && saved.uid !== undefined) {
      return imapMessageId(drafts, saved.uidValidity, saved.uid);
    }
    // A server without UIDPLUS doesn't say where it put it: find it by its Message-ID.
    const newest: ImapListing = await session.newest(drafts, 10);
    const found: ImapItem | undefined = newest.items.find(
      (item: ImapItem): boolean => item.messageId === input.messageId,
    );
    if (found === undefined) {
      throw new MailNotFoundError('The mail server didn’t say where it kept the draft.');
    }
    return imapMessageId(drafts, newest.uidValidity, found.uid);
  }

  public async updateDraft(
    draftId: MailMessageId,
    mail: OutgoingMail,
    original: MailMessageSummary | undefined,
    attachments: ReadonlyArray<OutgoingAttachment> = [],
  ): Promise<MailMessageId> {
    // IMAP can't change a message: the new one is kept first, then the old one goes.
    const saved: MailMessageId = await this.saveDraft(mail, original, attachments);
    await this.deleteDraft(draftId);
    return saved;
  }

  public async deleteDraft(draftId: MailMessageId): Promise<void> {
    const address: ImapMessageAddress | undefined = await this.current(draftId);
    if (address !== undefined) {
      const { session } = await this.link();
      await session.expunge(address.path, [address.uid]);
    }
  }

  public async move(message: MailMessageSummary, destination: MailFolderId): Promise<MailMessageId> {
    const outcomes: ReadonlyArray<BatchOutcome> = await this.moveMany([message], destination);
    const newId: MailMessageId | undefined = outcomes[0]?.newId;
    if (newId === undefined) {
      throw new MailNotFoundError('The mail server wouldn’t move that message.');
    }
    return newId;
  }

  public async archive(message: MailMessageSummary): Promise<MailMessageId> {
    return this.move(message, imapFolderId(await this.archivePath()));
  }

  public override async archiveMany(messages: ReadonlyArray<MailMessageSummary>): Promise<ReadonlyArray<BatchOutcome>> {
    return this.moveMany(messages, imapFolderId(await this.archivePath()));
  }

  // One MOVE per folder the messages are in, rather than one per message.
  public override async moveMany(
    messages: ReadonlyArray<MailMessageSummary>,
    destination: MailFolderId,
  ): Promise<ReadonlyArray<BatchOutcome>> {
    return this.moveMarked(messages, destination, []);
  }

  // The registered keywords mail filters learn from ($Junk, $NotJunk, $Phishing), which go along
  // with the message. A server that keeps no keywords of its own ignores them.
  public override async reportMany(
    messages: ReadonlyArray<MailMessageSummary>,
    report: MailReport,
    destination: MailFolderId,
  ): Promise<ReadonlyArray<BatchOutcome>> {
    switch (report) {
      case MailReport.Junk:
        return this.moveMarked(messages, destination, [
          { flag: notJunkKeyword, isOn: false },
          { flag: junkKeyword, isOn: true },
        ]);
      case MailReport.Phishing:
        return this.moveMarked(messages, destination, [
          { flag: notJunkKeyword, isOn: false },
          { flag: junkKeyword, isOn: true },
          { flag: phishingKeyword, isOn: true },
        ]);
      case MailReport.NotJunk:
        return this.moveMarked(messages, destination, [
          { flag: junkKeyword, isOn: false },
          { flag: phishingKeyword, isOn: false },
          { flag: notJunkKeyword, isOn: true },
        ]);
    }
  }

  private async moveMarked(
    messages: ReadonlyArray<MailMessageSummary>,
    destination: MailFolderId,
    marks: ReadonlyArray<ImapMark>,
  ): Promise<ReadonlyArray<BatchOutcome>> {
    const { session } = await this.link();
    const target: string = imapFolderPath(destination);
    return this.byFolder(
      messages,
      async (path: string, uids: ReadonlyArray<number>): Promise<ReadonlyMap<number, MailMessageId>> => {
        for (const mark of marks) {
          await session.setFlag(path, uids, mark.flag, mark.isOn);
        }
        const moved: { readonly uidValidity: string | undefined; readonly uids: ReadonlyMap<number, number> } =
          await session.move(path, uids, target);
        const ids: Map<number, MailMessageId> = new Map<number, MailMessageId>();
        for (const uid of uids) {
          const newUid: number | undefined = moved.uids.get(uid);
          // Without UIDPLUS the new UID is unknown: the next sync of the folder lists it.
          ids.set(
            uid,
            moved.uidValidity === undefined || newUid === undefined
              ? imapMessageId(target, '0', uid)
              : imapMessageId(target, moved.uidValidity, newUid),
          );
        }
        return ids;
      },
    );
  }

  public async setRead(message: MailMessageSummary, isRead: boolean): Promise<void> {
    await this.flagAll([message], seen, isRead, true);
  }

  public async setFlagged(message: MailMessageSummary, isFlagged: boolean): Promise<void> {
    await this.flagAll([message], flagged, isFlagged, true);
  }

  public override async setReadMany(
    messages: ReadonlyArray<MailMessageSummary>,
    isRead: boolean,
  ): Promise<ReadonlyArray<BatchOutcome>> {
    return this.flagAll(messages, seen, isRead, false);
  }

  public override async setFlaggedMany(
    messages: ReadonlyArray<MailMessageSummary>,
    isFlagged: boolean,
  ): Promise<ReadonlyArray<BatchOutcome>> {
    return this.flagAll(messages, flagged, isFlagged, false);
  }

  public async deletePermanently(message: MailMessageSummary): Promise<void> {
    const address: ImapMessageAddress | undefined = await this.current(message.id);
    if (address !== undefined) {
      const { session } = await this.link();
      await session.expunge(address.path, [address.uid]);
    }
  }

  public override async createFolder(name: string, parent: MailFolder | undefined): Promise<void> {
    const { session } = await this.link();
    await session.createMailbox(await this.childPath(parent === undefined ? '' : imapFolderPath(parent.id), name));
  }

  public override async renameFolder(folder: MailFolder, name: string): Promise<void> {
    const { session } = await this.link();
    const path: string = imapFolderPath(folder.id);
    await session.renameMailbox(path, await this.childPath(await this.parentOf(path), name));
  }

  public override async moveFolder(folder: MailFolder, parent: MailFolder | undefined): Promise<void> {
    const { session } = await this.link();
    const path: string = imapFolderPath(folder.id);
    const separator: string = await session.delimiter();
    const name: string = path.slice(path.lastIndexOf(separator) + 1);
    await session.renameMailbox(
      path,
      await this.childPath(parent === undefined ? '' : imapFolderPath(parent.id), name),
    );
  }

  // The folders inside go first, deepest first, so none is left without its parent.
  public override async deleteFolder(folder: MailFolder): Promise<void> {
    const { session } = await this.link();
    const path: string = imapFolderPath(folder.id);
    const separator: string = await session.delimiter();
    const inside: ReadonlyArray<string> = (await session.mailboxes())
      .map((mailbox: ImapMailbox): string => mailbox.path)
      .filter((each: string): boolean => each.startsWith(`${path}${separator}`))
      .sort((a: string, b: string): number => b.length - a.length);
    for (const each of inside) {
      await session.deleteMailbox(each);
    }
    await session.deleteMailbox(path);
  }

  private async link(): Promise<ImapLink> {
    this.linking ??= this.connect();
    return this.linking;
  }

  private async connect(): Promise<ImapLink> {
    try {
      const link: ImapLink = await this.open();
      // The server says the moment the inbox changes (IMAP IDLE), on a connection of its own.
      const onChange: (() => void) | undefined = this.onInboxChanged;
      if (onChange !== undefined && this.stopWatching === undefined) {
        this.stopWatching = link.session.watchInbox(onChange);
      }
      return link;
    } catch (error: unknown) {
      // No password yet, or a lost connection: the next call tries again.
      this.linking = undefined;
      throw error;
    }
  }

  private roleOf(mailbox: ImapMailbox): MailFolderRole {
    if (mailbox.path.toUpperCase() === 'INBOX') {
      return MailFolderRole.Inbox;
    }
    return (mailbox.specialUse === undefined ? undefined : roleOfUse.get(mailbox.specialUse)) ?? MailFolderRole.Other;
  }

  private async pathFor(role: MailFolderRole): Promise<string | undefined> {
    if (this.paths.size === 0) {
      await this.listFolders();
    }
    return this.paths.get(role);
  }

  // An account without an Archive folder gets one, as other mail apps make it.
  private async archivePath(): Promise<string> {
    const existing: string | undefined = await this.pathFor(MailFolderRole.Archive);
    if (existing !== undefined) {
      return existing;
    }
    const { session } = await this.link();
    await session.createMailbox('Archive');
    await this.listFolders();
    return this.paths.get(MailFolderRole.Archive) ?? 'Archive';
  }

  private async childPath(parentPath: string, name: string): Promise<string> {
    const { session } = await this.link();
    const separator: string = await session.delimiter();
    if (separator !== '' && name.includes(separator)) {
      throw new MailUnsupportedError(`A folder name can’t have “${separator}” in it on this account.`);
    }
    return parentPath === '' ? name : `${parentPath}${separator}${name}`;
  }

  private async parentOf(path: string): Promise<string> {
    const { session } = await this.link();
    const separator: string = await session.delimiter();
    const at: number = path.lastIndexOf(separator);
    return at < 0 ? '' : path.slice(0, at);
  }

  private async summariesOf(
    folderId: MailFolderId,
    path: string,
    listing: ImapListing,
  ): Promise<ReadonlyArray<MailMessageSummary>> {
    const summaries: Array<MailMessageSummary> = [];
    for (const item of listing.items) {
      summaries.push({
        accountId: this.account.id,
        id: imapMessageId(path, listing.uidValidity, item.uid),
        folderId,
        threadId: imapThreadId(rootOf(item, path)),
        from: item.from,
        to: item.to,
        subject: item.subject,
        preview: await previewOfHead(item.head),
        receivedAt: item.receivedAt,
        isRead: item.flags.has(seen),
        isFlagged: item.flags.has(flagged),
        hasAttachments: item.hasAttachments,
      });
    }
    return summaries;
  }

  // Where a message is, if its mailbox still numbers messages as it did when it was listed; after a
  // UIDVALIDITY change the same UID could be another message.
  private async current(id: MailMessageId): Promise<ImapMessageAddress | undefined> {
    const address: ImapMessageAddress = imapMessageAddress(id);
    const known: { readonly value: string; readonly at: number } | undefined = this.validities.get(address.path);
    let validity: string;
    if (known !== undefined && this.now() - known.at < validityLifetime) {
      validity = known.value;
    } else {
      const { session } = await this.link();
      validity = (await session.state(address.path)).uidValidity;
      this.validities.set(address.path, { value: validity, at: this.now() });
    }
    return validity === address.uidValidity ? address : undefined;
  }

  private async sourceOf(id: MailMessageId): Promise<Uint8Array> {
    const address: ImapMessageAddress | undefined = await this.current(id);
    const { session } = await this.link();
    const source: Uint8Array | undefined =
      address === undefined ? undefined : await session.source(address.path, address.uid, largestMessage);
    if (source === undefined) {
      throw new MailNotFoundError('That message is gone from the server, or too large for Orbit to open (over 30 MB).');
    }
    return source;
  }

  private async parsed(id: MailMessageId): Promise<ParsedMail> {
    if (this.lastParsed?.id === id) {
      return this.lastParsed.mail;
    }
    const mail: ParsedMail = await parseRawMessage(await this.sourceOf(id));
    this.lastParsed = { id, mail };
    return mail;
  }

  private async flagAll(
    messages: ReadonlyArray<MailMessageSummary>,
    flag: string,
    isOn: boolean,
    isStrict: boolean,
  ): Promise<ReadonlyArray<BatchOutcome>> {
    const { session } = await this.link();
    const outcomes: ReadonlyArray<BatchOutcome> = await this.byFolder(
      messages,
      async (path: string, uids: ReadonlyArray<number>): Promise<ReadonlyMap<number, MailMessageId>> => {
        await session.setFlag(path, uids, flag, isOn);
        const ids: Map<number, MailMessageId> = new Map<number, MailMessageId>();
        for (const message of messages) {
          const address: ImapMessageAddress = imapMessageAddress(message.id);
          if (address.path === path) {
            ids.set(address.uid, message.id);
          }
        }
        return ids;
      },
    );
    if (isStrict && outcomes.some((outcome: BatchOutcome): boolean => outcome.newId === undefined)) {
      throw new MailNotFoundError('That message is not on the server any more.');
    }
    return outcomes;
  }

  // Messages grouped by mailbox, one command each; a refusal is kept to its group, a lost
  // connection stops the whole batch.
  private async byFolder(
    messages: ReadonlyArray<MailMessageSummary>,
    change: (path: string, uids: ReadonlyArray<number>) => Promise<ReadonlyMap<number, MailMessageId>>,
  ): Promise<ReadonlyArray<BatchOutcome>> {
    const groups: Map<string, Array<MailMessageSummary>> = new Map<string, Array<MailMessageSummary>>();
    const gone: Array<MailMessageSummary> = [];
    for (const message of messages) {
      const address: ImapMessageAddress | undefined = await this.current(message.id);
      if (address === undefined) {
        gone.push(message);
        continue;
      }
      const group: Array<MailMessageSummary> = groups.get(address.path) ?? [];
      group.push(message);
      groups.set(address.path, group);
    }
    const outcomes: Array<BatchOutcome> = gone.map((message: MailMessageSummary): BatchOutcome => ({
      message,
      newId: undefined,
    }));
    for (const [path, group] of groups) {
      const uids: ReadonlyArray<number> = group.map(
        (message: MailMessageSummary): number => imapMessageAddress(message.id).uid,
      );
      let ids: ReadonlyMap<number, MailMessageId>;
      try {
        ids = await change(path, uids);
      } catch (error: unknown) {
        if (error instanceof NetworkError) {
          throw error;
        }
        ids = new Map<number, MailMessageId>();
      }
      for (const message of group) {
        outcomes.push({ message, newId: ids.get(imapMessageAddress(message.id).uid) });
      }
    }
    return outcomes;
  }

  private from(): MailAddress {
    return { name: this.account.displayName, address: this.account.email };
  }

  private boundary(): string {
    return `orbit-${randomBytes(12).toString('hex')}`;
  }

  private newMessageId(): string {
    const domain: string = this.account.email
      .slice(this.account.email.lastIndexOf('@') + 1)
      .replace(/[^A-Za-z0-9.-]/g, '');
    return `<${randomBytes(16).toString('hex')}@${domain === '' ? 'orbit.invalid' : domain}>`;
  }

  // The compose window shows the quoted or forwarded original, so what is sent is what was seen.
  private async compose(
    mail: OutgoingMail,
    original: MailMessageSummary | undefined,
    attachments: ReadonlyArray<OutgoingAttachment>,
  ): Promise<MimeMessageInput> {
    let inReplyTo: string | undefined;
    let references: string | undefined;
    if (original !== undefined && mail.mode !== ComposeMode.New && mail.mode !== ComposeMode.Forward) {
      const address: ImapMessageAddress | undefined = await this.current(original.id);
      const { session } = await this.link();
      const item: ImapItem | undefined =
        address === undefined ? undefined : await session.item(address.path, address.uid);
      if (item?.messageId !== undefined) {
        inReplyTo = item.messageId;
        references = `${item.references} ${item.messageId}`.trim();
      }
    }
    return {
      from: this.from(),
      to: mail.to,
      cc: mail.cc,
      bcc: mail.bcc,
      subject: mail.subject,
      text: outgoingText(mail),
      html: outgoingHtml(mail),
      date: new Date(this.now()),
      inReplyTo,
      references,
      attachments,
      messageId: this.newMessageId(),
      boundary: this.boundary(),
    };
  }
}
