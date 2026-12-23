import { gmailRawSchema } from './dto/gmail-raw-schema';
import { randomBytes } from 'node:crypto';

import type { Account } from '@shared/accounts/account';
import { ComposeMode } from '@shared/mail/compose-mode';
import { isMailFolderId } from '@shared/mail/is-mail-folder-id';
import { isMailMessageId } from '@shared/mail/is-mail-message-id';
import type { MailAttachmentId } from '@shared/mail/mail-attachment-id';
import type { MailFolder } from '@shared/mail/mail-folder';
import type { MailFolderId } from '@shared/mail/mail-folder-id';
import type { MailSearchFilters } from '@shared/mail/mail-search-filters';
import { MailFolderRole } from '@shared/mail/mail-folder-role';
import type { MailMessageId } from '@shared/mail/mail-message-id';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import { outgoingHtml } from '@shared/mail/outgoing-html';
import type { OutgoingMail } from '@shared/mail/outgoing-mail';
import { outgoingText } from '@shared/mail/outgoing-text';

import { HttpMethod } from '../../net/http-method';
import { buildMimeMessage } from '../compose/build-mime-message';
import type { OutgoingAttachment } from '../compose/outgoing-attachment';
import type { CalendarMessage } from '../cross-part/calendar-message';
import { renderMailMarkdown } from '@shared/mail/render-mail-markdown';
import { MailNotFoundError } from '../errors/mail-not-found-error';
import { mapWithConcurrency } from '../map-with-concurrency';
import type { AttachmentContent } from '../providers/attachment-content';
import type { FetchedMessage } from '../providers/fetched-message';
import type { FolderSyncPage } from '../providers/folder-sync-page';
import type { BatchOutcome } from '../providers/batch-outcome';
import type { OlderPage } from '../providers/older-page';
import { MailFolderModel } from '../providers/mail-folder-model';
import { MailProvider } from '../providers/mail-provider';
import type { GmailAttachmentDto } from './dto/gmail-attachment-dto';
import { gmailAttachmentSchema } from './dto/gmail-attachment-schema';
import type { GmailDraftDto } from './dto/gmail-draft-dto';
import { gmailDraftSchema } from './dto/gmail-draft-schema';
import type { GmailDraftListDto } from './dto/gmail-draft-list-dto';
import { gmailDraftListSchema } from './dto/gmail-draft-list-schema';
import type { GmailHistoryChangeDto } from './dto/gmail-history-change-dto';
import type { GmailHistoryDto } from './dto/gmail-history-dto';
import type { GmailHistoryListDto } from './dto/gmail-history-list-dto';
import { gmailHistoryListSchema } from './dto/gmail-history-list-schema';
import type { GmailLabelDto } from './dto/gmail-label-dto';
import type { GmailLabelListDto } from './dto/gmail-label-list-dto';
import { gmailLabelListSchema } from './dto/gmail-label-list-schema';
import { gmailLabelSchema } from './dto/gmail-label-schema';
import type { GmailMessageDto } from './dto/gmail-message-dto';
import type { GmailMessageListDto } from './dto/gmail-message-list-dto';
import { gmailMessageListSchema } from './dto/gmail-message-list-schema';
import type { GmailMessageRefDto } from './dto/gmail-message-ref-dto';
import { gmailMessageSchema } from './dto/gmail-message-schema';
import type { GmailPartDto } from './dto/gmail-part-dto';
import type { GmailProfileDto } from './dto/gmail-profile-dto';
import { gmailProfileSchema } from './dto/gmail-profile-schema';
import type { GmailClient } from './gmail-client';
import { GmailMessageMapper } from './gmail-message-mapper';
import { isWithinDays } from '../search/is-within-days';
import { buildGmailQuery } from '../search/build-gmail-query';
import type { SearchHits } from '../providers/search-hits';
import { asGmailFolderId } from './as-gmail-folder-id';
import type { GmailOutgoing } from './gmail-outgoing';

/** Gmail's system labels Orbit shows as folders, with their roles and names. */
const systemLabels: ReadonlyMap<string, readonly [MailFolderRole, string]> = new Map<
  string,
  readonly [MailFolderRole, string]
>([
  ['INBOX', [MailFolderRole.Inbox, 'Inbox']],
  ['DRAFT', [MailFolderRole.Drafts, 'Drafts']],
  ['SENT', [MailFolderRole.Sent, 'Sent']],
  ['SPAM', [MailFolderRole.Junk, 'Spam']],
  ['TRASH', [MailFolderRole.Trash, 'Bin']],
]);

/**
 * Orbit's own id for All Mail, which Gmail lists without a label. It is never a Gmail label id
 * (those are upper-case words or `Label_` and a number), so it is never sent to Gmail as one.
 */
const allMail: string = 'orbit-all-mail';
/** Stands for "whichever folder the message is in", for searching every folder. */
const anyFolderId: MailFolderId = asGmailFolderId('orbit-any-folder');
/** Messages in these are not in All Mail. */
const outsideAllMail: ReadonlyArray<string> = ['SPAM', 'TRASH'];

/** Gmail's batchModify takes at most this many messages. */
const largestBatch: number = 1000;
/** Drafts are looked up through at most this many pages of a hundred. */
const maximumDraftPages: number = 5;
/** Beyond this, a message goes through the upload endpoint rather than as JSON. */
const largestJsonMessage: number = 4 * 1024 * 1024;

const metadata: string = 'format=metadata&metadataHeaders=From&metadataHeaders=To&metadataHeaders=Subject';
const firstSyncSize: number = 50;
/** Labels whose counts are fetched; any beyond are listed without them. */
const maximumCountedLabels: number = 200;
/** Gmail's separator for nested labels. */
const nesting: string = '/';
const maximumHistoryPages: number = 5;

function changedIds(changes: ReadonlyArray<GmailHistoryChangeDto> | undefined): ReadonlyArray<string> {
  return (changes ?? []).map((change: GmailHistoryChangeDto): string => change.message.id);
}

/**
 * {@link MailProvider} over the Gmail API. Labels are shown as folders, and a message is in every
 * folder whose label it carries; All Mail holds everything outside Spam and Bin, so archived mail
 * (which only loses the Inbox label) stays in reach. A folder's first sync lists its newest
 * messages, and later syncs read the mailbox history from where the last one stopped.
 */
export class GmailMailProvider extends MailProvider {
  private readonly mapper: GmailMessageMapper = new GmailMessageMapper();

  public constructor(
    private readonly gmail: GmailClient,
    private readonly account: Account,
    private readonly now: () => number,
  ) {
    super();
  }

  public override get folderModel(): MailFolderModel {
    return MailFolderModel.Labels;
  }

  public async listFolders(): Promise<ReadonlyArray<MailFolder>> {
    const list: GmailLabelListDto = await this.gmail.get('/labels', gmailLabelListSchema);
    const kept: Array<GmailLabelDto> = (list.labels ?? []).filter(
      (label: GmailLabelDto): boolean => systemLabels.has(label.id) || label.type === 'user',
    );
    const counted: ReadonlyArray<GmailLabelDto> = await mapWithConcurrency(
      kept.slice(0, maximumCountedLabels),
      5,
      // Only the counts are taken from the details; the label is as the list named it.
      async (label: GmailLabelDto): Promise<GmailLabelDto> => {
        const detail: GmailLabelDto = await this.gmail.get(`/labels/${encodeURIComponent(label.id)}`, gmailLabelSchema);
        return { ...label, messagesUnread: detail.messagesUnread, messagesTotal: detail.messagesTotal };
      },
    );
    const detailed: ReadonlyArray<GmailLabelDto> = [...counted, ...kept.slice(maximumCountedLabels)];
    // A nested label is named with its parents ("Projects/Orbit"); it shows under its parent's folder.
    const byPath: ReadonlyMap<string, string> = new Map<string, string>(
      kept.map((label: GmailLabelDto): readonly [string, string] => [label.name, label.id]),
    );
    const order: Array<string> = ['INBOX', 'DRAFT', 'SENT', allMail, 'SPAM', 'TRASH'];
    const all: ReadonlyArray<MailFolder> = isMailFolderId(allMail)
      ? [
          {
            accountId: this.account.id,
            id: allMail,
            name: 'All Mail',
            role: MailFolderRole.All,
            unreadCount: 0,
            totalCount: 0,
          },
        ]
      : [];
    return [
      ...all,
      ...detailed.flatMap((label: GmailLabelDto): ReadonlyArray<MailFolder> => {
        if (!isMailFolderId(label.id)) {
          return [];
        }
        const system: readonly [MailFolderRole, string] | undefined = systemLabels.get(label.id);
        const cut: number = label.name.lastIndexOf(nesting);
        const parent: string | undefined =
          system === undefined && cut > 0 ? byPath.get(label.name.slice(0, cut)) : undefined;
        const parentId: MailFolderId | undefined = parent !== undefined && isMailFolderId(parent) ? parent : undefined;
        return [
          {
            accountId: this.account.id,
            id: label.id,
            name: system?.[1] ?? (parentId === undefined ? label.name : label.name.slice(cut + 1)),
            role: system?.[0] ?? MailFolderRole.Other,
            unreadCount: Math.max(0, label.messagesUnread ?? 0),
            totalCount: Math.max(0, label.messagesTotal ?? 0),
            ...(parentId === undefined ? {} : { parentId }),
          },
        ];
      }),
    ].sort((a: MailFolder, b: MailFolder): number => {
      const ai: number = order.indexOf(a.id);
      const bi: number = order.indexOf(b.id);
      return (ai < 0 ? order.length : ai) - (bi < 0 ? order.length : bi) || a.name.localeCompare(b.name);
    });
  }

  public override async createFolder(name: string, parent: MailFolder | undefined): Promise<void> {
    const path: string = parent === undefined ? name : `${await this.pathOf(parent)}${nesting}${name}`;
    await this.gmail.post(
      '/labels',
      { name: path, labelListVisibility: 'labelShow', messageListVisibility: 'show' },
      gmailLabelSchema,
    );
  }

  public override async renameFolder(folder: MailFolder, name: string): Promise<void> {
    const old: string = await this.pathOf(folder);
    const cut: number = old.lastIndexOf(nesting);
    await this.relabel(old, cut < 0 ? name : `${old.slice(0, cut + 1)}${name}`);
  }

  public override async moveFolder(folder: MailFolder, parent: MailFolder | undefined): Promise<void> {
    const old: string = await this.pathOf(folder);
    const leaf: string = old.slice(old.lastIndexOf(nesting) + 1);
    await this.relabel(old, parent === undefined ? leaf : `${await this.pathOf(parent)}${nesting}${leaf}`);
  }

  // Deleting a label leaves its messages where else they are, in All Mail at least.
  public override async deleteFolder(folder: MailFolder): Promise<void> {
    const old: string = await this.pathOf(folder);
    const family: ReadonlyArray<GmailLabelDto> = (await this.userLabels()).filter(
      (label: GmailLabelDto): boolean => label.name === old || label.name.startsWith(`${old}${nesting}`),
    );
    // The deepest first, so a parent never goes while its labels are still being deleted.
    for (const label of [...family].sort(
      (a: GmailLabelDto, b: GmailLabelDto): number => b.name.length - a.name.length,
    )) {
      await this.gmail.delete(`/labels/${encodeURIComponent(label.id)}`);
    }
  }

  public async syncFolder(folder: MailFolder, cursor: string | undefined): Promise<FolderSyncPage> {
    const labels: Map<MailMessageId, ReadonlyArray<MailFolderId>> = new Map<
      MailMessageId,
      ReadonlyArray<MailFolderId>
    >();
    const page: FolderSyncPage = await this.syncFolderPage(folder, cursor, labels);
    return { ...page, folderIdsOf: labels };
  }

  private async syncFolderPage(
    folder: MailFolder,
    cursor: string | undefined,
    labels: Map<MailMessageId, ReadonlyArray<MailFolderId>>,
  ): Promise<FolderSyncPage> {
    if (cursor !== undefined) {
      try {
        return await this.syncFromHistory(folder, cursor, labels);
      } catch (error: unknown) {
        // A history id older than about a week is refused; start the folder over.
        if (!(error instanceof MailNotFoundError)) {
          throw error;
        }
      }
    }
    const profile: GmailProfileDto = await this.gmail.get('/profile', gmailProfileSchema);
    // messages.list leaves out Spam and Bin unless asked, even when listing those labels.
    const spamOrTrash: string = folder.id === 'SPAM' || folder.id === 'TRASH' ? '&includeSpamTrash=true' : '';
    // All Mail is every message outside Spam and Bin: messages.list with no label.
    const label: string = folder.id === allMail ? '' : `labelIds=${encodeURIComponent(folder.id)}&`;
    const list: GmailMessageListDto = await this.gmail.get(
      `/messages?${label}maxResults=${String(firstSyncSize)}${spamOrTrash}`,
      gmailMessageListSchema,
    );
    const changed: ReadonlyArray<MailMessageSummary | undefined> = await mapWithConcurrency(
      list.messages ?? [],
      5,
      async (ref: GmailMessageRefDto): Promise<MailMessageSummary | undefined> =>
        this.fetchSummary(ref.id, folder, labels),
    );
    return {
      changed: changed.filter(
        (summary: MailMessageSummary | undefined): summary is MailMessageSummary => summary !== undefined,
      ),
      removed: [],
      replacesAll: true,
      cursor: profile.historyId,
      hasMore: false,
    };
  }

  public async fetchOlder(
    folder: MailFolder,
    cursor: string | undefined,
    before: string | undefined,
  ): Promise<OlderPage> {
    const label: string = folder.id === allMail ? '' : `labelIds=${encodeURIComponent(folder.id)}&`;
    const spamOrTrash: string = folder.id === 'SPAM' || folder.id === 'TRASH' ? '&includeSpamTrash=true' : '';
    // The first older page starts from the oldest message kept (Gmail's `before:` takes seconds).
    const from: string =
      cursor !== undefined
        ? `&pageToken=${encodeURIComponent(cursor)}`
        : before === undefined
          ? ''
          : `&q=${encodeURIComponent(`before:${String(Math.floor(Date.parse(before) / 1000))}`)}`;
    const list: GmailMessageListDto = await this.gmail.get(
      `/messages?${label}maxResults=${String(firstSyncSize)}${spamOrTrash}${from}`,
      gmailMessageListSchema,
    );
    const labels: Map<MailMessageId, ReadonlyArray<MailFolderId>> = new Map<
      MailMessageId,
      ReadonlyArray<MailFolderId>
    >();
    const found: ReadonlyArray<MailMessageSummary | undefined> = await mapWithConcurrency(
      list.messages ?? [],
      5,
      async (ref: GmailMessageRefDto): Promise<MailMessageSummary | undefined> =>
        this.fetchSummary(ref.id, folder, labels),
    );
    return {
      messages: found.filter(
        (summary: MailMessageSummary | undefined): summary is MailMessageSummary => summary !== undefined,
      ),
      folderIdsOf: labels,
      cursor: list.nextPageToken,
    };
  }

  public async searchServer(
    query: string,
    filters: MailSearchFilters | undefined,
    folder: MailFolder | undefined,
    limit: number,
  ): Promise<SearchHits> {
    // The folder goes as a label id, never in the search words, so nothing typed can widen it.
    const label: string =
      folder === undefined || folder.id === allMail ? '' : `labelIds=${encodeURIComponent(folder.id)}&`;
    const list: GmailMessageListDto = await this.gmail.get(
      `/messages?${label}maxResults=${String(Math.min(limit, 100))}&q=${encodeURIComponent(buildGmailQuery(query, filters))}`,
      gmailMessageListSchema,
    );
    const labels: Map<MailMessageId, ReadonlyArray<MailFolderId>> = new Map<
      MailMessageId,
      ReadonlyArray<MailFolderId>
    >();
    const found: ReadonlyArray<MailMessageSummary | undefined> = await mapWithConcurrency(
      list.messages ?? [],
      5,
      async (ref: GmailMessageRefDto): Promise<MailMessageSummary | undefined> =>
        this.fetchSummary(ref.id, folder ?? this.anyFolder(), labels),
    );
    return {
      messages: found.filter(
        (summary: MailMessageSummary | undefined): summary is MailMessageSummary =>
          summary !== undefined && isWithinDays(summary.receivedAt, filters),
      ),
      folderIdsOf: labels,
    };
  }

  public async getMessage(summary: MailMessageSummary): Promise<FetchedMessage> {
    const dto: GmailMessageDto = await this.gmail.get(
      `/messages/${encodeURIComponent(summary.id)}?format=full`,
      gmailMessageSchema,
    );
    return this.mapper.toFetched(summary, dto);
  }

  public override async getSource(message: MailMessageSummary): Promise<string> {
    const answer: { readonly raw: string } = await this.gmail.get(
      `/messages/${encodeURIComponent(message.id)}?format=raw`,
      gmailRawSchema,
    );
    return Buffer.from(answer.raw, 'base64url').toString('utf8');
  }

  public async getAttachment(messageId: MailMessageId, attachmentId: MailAttachmentId): Promise<AttachmentContent> {
    const message: GmailMessageDto = await this.gmail.get(
      `/messages/${encodeURIComponent(messageId)}?format=full`,
      gmailMessageSchema,
    );
    let part: GmailPartDto | undefined;
    const find: (candidate: GmailPartDto) => void = (candidate: GmailPartDto): void => {
      if (candidate.body?.attachmentId === attachmentId) {
        part = candidate;
      }
      for (const child of candidate.parts ?? []) {
        find(child);
      }
    };
    if (message.payload !== undefined) {
      find(message.payload);
    }
    const content: GmailAttachmentDto = await this.gmail.get(
      `/messages/${encodeURIComponent(messageId)}/attachments/${encodeURIComponent(attachmentId)}`,
      gmailAttachmentSchema,
    );
    return {
      name: part?.filename ?? 'attachment',
      contentType: part?.mimeType ?? 'application/octet-stream',
      bytes: Buffer.from(content.data, 'base64url'),
    };
  }

  public async send(
    mail: OutgoingMail,
    original: MailMessageSummary | undefined,
    attachments: ReadonlyArray<OutgoingAttachment> = [],
  ): Promise<void> {
    const outgoing: GmailOutgoing = await this.compose(mail, original, attachments);
    const thread: Readonly<Record<string, string>> =
      outgoing.threadId === undefined ? {} : { threadId: outgoing.threadId };
    if (outgoing.mime.length > largestJsonMessage) {
      await this.gmail.upload('/messages/send', thread, outgoing.mime, this.boundary(), gmailMessageSchema);
      return;
    }
    await this.gmail.postWithoutAnswer('/messages/send', { raw: this.encode(outgoing.mime), ...thread });
  }

  public async sendCalendarMessage(message: CalendarMessage): Promise<void> {
    const raw: string = buildMimeMessage({
      from: { name: this.account.displayName, address: this.account.email },
      to: message.to,
      cc: [],
      bcc: [],
      subject: message.subject,
      text: message.text,
      html: renderMailMarkdown(message.text),
      date: new Date(this.now()),
      calendarReply: message.ics,
      calendarMethod: message.method,
      boundary: `orbit-${randomBytes(12).toString('hex')}`,
    });
    await this.gmail.postWithoutAnswer('/messages/send', { raw: Buffer.from(raw, 'utf8').toString('base64url') });
  }

  public async saveDraft(
    mail: OutgoingMail,
    original: MailMessageSummary | undefined,
    attachments: ReadonlyArray<OutgoingAttachment> = [],
  ): Promise<MailMessageId> {
    const outgoing: GmailOutgoing = await this.compose(mail, original, attachments);
    const thread: Readonly<Record<string, string>> =
      outgoing.threadId === undefined ? {} : { threadId: outgoing.threadId };
    const draft: GmailDraftDto =
      outgoing.mime.length > largestJsonMessage
        ? await this.gmail.upload('/drafts', { message: thread }, outgoing.mime, this.boundary(), gmailDraftSchema)
        : await this.gmail.post(
            '/drafts',
            { message: { raw: this.encode(outgoing.mime), ...thread } },
            gmailDraftSchema,
          );
    if (!isMailMessageId(draft.message.id)) {
      throw new MailNotFoundError('Gmail returned a draft id Orbit cannot use.');
    }
    return draft.message.id;
  }

  public async updateDraft(
    draftId: MailMessageId,
    mail: OutgoingMail,
    original: MailMessageSummary | undefined,
    attachments: ReadonlyArray<OutgoingAttachment> = [],
  ): Promise<MailMessageId> {
    const draft: string | undefined = await this.draftIdOf(draftId);
    if (draft === undefined) {
      return this.saveDraft(mail, original, attachments);
    }
    const outgoing: GmailOutgoing = await this.compose(mail, original, attachments);
    const thread: Readonly<Record<string, string>> =
      outgoing.threadId === undefined ? {} : { threadId: outgoing.threadId };
    const path: string = `/drafts/${encodeURIComponent(draft)}`;
    const updated: GmailDraftDto =
      outgoing.mime.length > largestJsonMessage
        ? await this.gmail.upload(
            path,
            { id: draft, message: thread },
            outgoing.mime,
            this.boundary(),
            gmailDraftSchema,
            HttpMethod.Put,
          )
        : await this.gmail.put(
            path,
            { id: draft, message: { raw: this.encode(outgoing.mime), ...thread } },
            gmailDraftSchema,
          );
    if (!isMailMessageId(updated.message.id)) {
      throw new MailNotFoundError('Gmail returned a draft id Orbit cannot use.');
    }
    return updated.message.id;
  }

  public async deleteDraft(draftId: MailMessageId): Promise<void> {
    const draft: string | undefined = await this.draftIdOf(draftId);
    if (draft !== undefined) {
      await this.gmail.delete(`/drafts/${encodeURIComponent(draft)}`);
    }
  }

  // Moving swaps one label for another. All Mail is no label: moving there takes the source's off,
  // and moving out of it only adds the destination's.
  public async move(
    message: MailMessageSummary,
    destination: MailFolderId,
    source: MailFolderId = message.folderId,
  ): Promise<MailMessageId> {
    if (destination === 'TRASH') {
      await this.gmail.postWithoutAnswer(`/messages/${encodeURIComponent(message.id)}/trash`, {});
    } else {
      await this.modify(
        message,
        destination === allMail ? [] : [destination],
        source === allMail || source === destination ? [] : [source],
      );
    }
    return message.id;
  }

  // Gmail's archive takes only the Inbox label off; the message keeps its other labels.
  public async archive(message: MailMessageSummary): Promise<MailMessageId> {
    await this.modify(message, [], ['INBOX']);
    return message.id;
  }

  public override async archiveMany(messages: ReadonlyArray<MailMessageSummary>): Promise<ReadonlyArray<BatchOutcome>> {
    return this.batchModify(messages, [], ['INBOX']);
  }

  public override async moveMany(
    messages: ReadonlyArray<MailMessageSummary>,
    destination: MailFolderId,
    source?: MailFolderId,
  ): Promise<ReadonlyArray<BatchOutcome>> {
    // The bin isn't a label a batch can add; each message is binned on its own.
    if (destination === 'TRASH') {
      return super.moveMany(messages, destination, source);
    }
    const from: string | undefined = source ?? messages[0]?.folderId;
    return this.batchModify(
      messages,
      destination === allMail ? [] : [destination],
      from === undefined || from === allMail || from === destination ? [] : [from],
    );
  }

  public override async setReadMany(
    messages: ReadonlyArray<MailMessageSummary>,
    isRead: boolean,
  ): Promise<ReadonlyArray<BatchOutcome>> {
    return this.batchModify(messages, isRead ? [] : ['UNREAD'], isRead ? ['UNREAD'] : []);
  }

  public override async setFlaggedMany(
    messages: ReadonlyArray<MailMessageSummary>,
    isFlagged: boolean,
  ): Promise<ReadonlyArray<BatchOutcome>> {
    return this.batchModify(messages, isFlagged ? ['STARRED'] : [], isFlagged ? [] : ['STARRED']);
  }

  public override async setLabel(message: MailMessageSummary, label: MailFolderId, isApplied: boolean): Promise<void> {
    if (label === allMail) {
      return;
    }
    await this.modify(message, isApplied ? [label] : [], isApplied ? [] : [label]);
  }

  public async setRead(message: MailMessageSummary, isRead: boolean): Promise<void> {
    await this.modify(message, isRead ? [] : ['UNREAD'], isRead ? ['UNREAD'] : []);
  }

  public async setFlagged(message: MailMessageSummary, isFlagged: boolean): Promise<void> {
    await this.modify(message, isFlagged ? ['STARRED'] : [], isFlagged ? [] : ['STARRED']);
  }

  public async deletePermanently(message: MailMessageSummary): Promise<void> {
    await this.gmail.delete(`/messages/${encodeURIComponent(message.id)}`);
  }

  private async syncFromHistory(
    folder: MailFolder,
    cursor: string,
    labels: Map<MailMessageId, ReadonlyArray<MailFolderId>>,
  ): Promise<FolderSyncPage> {
    const deleted: Set<string> = new Set<string>();
    const touched: Set<string> = new Set<string>();
    let historyId: string = cursor;
    let lastRecordId: string | undefined;
    let pageToken: string | undefined;
    for (let page: number = 0; page < maximumHistoryPages; page++) {
      const token: string = pageToken === undefined ? '' : `&pageToken=${encodeURIComponent(pageToken)}`;
      const label: string = folder.id === allMail ? '' : `&labelId=${encodeURIComponent(folder.id)}`;
      const history: GmailHistoryListDto = await this.gmail.get(
        `/history?startHistoryId=${encodeURIComponent(cursor)}${label}&maxResults=100${token}`,
        gmailHistoryListSchema,
      );
      for (const record of history.history ?? []) {
        this.collect(record, touched, deleted);
        lastRecordId = record.id ?? lastRecordId;
      }
      historyId = history.historyId ?? historyId;
      pageToken = history.nextPageToken;
      if (pageToken === undefined) {
        break;
      }
    }
    const changed: Array<MailMessageSummary> = [];
    const removed: Array<MailMessageId> = [...deleted].filter((id: string): id is MailMessageId => isMailMessageId(id));
    const fetched: ReadonlyArray<readonly [string, MailMessageSummary | undefined]> = await mapWithConcurrency(
      [...touched].filter((id: string): boolean => !deleted.has(id)),
      5,
      async (id: string): Promise<readonly [string, MailMessageSummary | undefined]> => [
        id,
        await this.fetchSummary(id, folder, labels),
      ],
    );
    for (const [id, summary] of fetched) {
      if (summary !== undefined) {
        changed.push(summary);
      } else if (isMailMessageId(id)) {
        removed.push(id);
      }
    }
    // With pages still unread, carry on after the last record read: the list's own historyId is the
    // mailbox's newest, and jumping to it would skip the records on the pages not read.
    const hasMore: boolean = pageToken !== undefined && lastRecordId !== undefined;
    return {
      changed,
      removed,
      replacesAll: false,
      cursor: hasMore ? (lastRecordId ?? historyId) : historyId,
      hasMore,
    };
  }

  private collect(record: GmailHistoryDto, touched: Set<string>, deleted: Set<string>): void {
    for (const id of changedIds(record.messagesDeleted)) {
      deleted.add(id);
    }
    for (const id of [
      ...changedIds(record.messagesAdded),
      ...changedIds(record.labelsAdded),
      ...changedIds(record.labelsRemoved),
    ]) {
      touched.add(id);
    }
  }

  // Answers `undefined` when the message is gone or no longer in the folder, and notes every folder
  // it is in, so a message with two labels shows under both.
  private async userLabels(): Promise<ReadonlyArray<GmailLabelDto>> {
    const list: GmailLabelListDto = await this.gmail.get('/labels', gmailLabelListSchema);
    return (list.labels ?? []).filter((label: GmailLabelDto): boolean => label.type === 'user');
  }

  // A label's full name, with its parents: what Gmail nests by.
  private async pathOf(folder: MailFolder): Promise<string> {
    const label: GmailLabelDto | undefined = (await this.userLabels()).find(
      (candidate: GmailLabelDto): boolean => candidate.id === folder.id,
    );
    if (label === undefined) {
      throw new MailNotFoundError('There is no such label.');
    }
    return label.name;
  }

  // Renames a label and every label inside it, which Gmail keeps as separate labels.
  private async relabel(old: string, renamed: string): Promise<void> {
    for (const label of await this.userLabels()) {
      if (label.name === old || label.name.startsWith(`${old}${nesting}`)) {
        await this.gmail.patch(
          `/labels/${encodeURIComponent(label.id)}`,
          { name: `${renamed}${label.name.slice(old.length)}` },
          gmailLabelSchema,
        );
      }
    }
  }

  private async fetchSummary(
    id: string,
    folder: MailFolder,
    labels: Map<MailMessageId, ReadonlyArray<MailFolderId>>,
  ): Promise<MailMessageSummary | undefined> {
    let dto: GmailMessageDto;
    try {
      dto = await this.gmail.get(`/messages/${encodeURIComponent(id)}?${metadata}`, gmailMessageSchema);
    } catch (error: unknown) {
      if (error instanceof MailNotFoundError) {
        return undefined;
      }
      throw error;
    }
    const carried: ReadonlyArray<string> = dto.labelIds ?? [];
    const isInAllMail: boolean = !carried.some((label: string): boolean => outsideAllMail.includes(label));
    const folders: ReadonlyArray<MailFolderId> = [...carried, ...(isInAllMail ? [allMail] : [])].filter(isMailFolderId);
    const listedIn: MailFolderId | undefined = folder.id === anyFolderId ? folders[0] : folder.id;
    if (listedIn === undefined || !folders.includes(listedIn)) {
      return undefined;
    }
    const summary: MailMessageSummary | undefined = this.mapper.toSummary(this.account.id, dto, listedIn);
    if (summary !== undefined) {
      labels.set(summary.id, folders);
    }
    return summary;
  }

  // Gmail changes up to a thousand messages' labels in one request; a refused batch fails them all.
  private async batchModify(
    messages: ReadonlyArray<MailMessageSummary>,
    add: ReadonlyArray<string>,
    remove: ReadonlyArray<string>,
  ): Promise<ReadonlyArray<BatchOutcome>> {
    const outcomes: Array<BatchOutcome> = [];
    for (let start: number = 0; start < messages.length; start += largestBatch) {
      const chunk: ReadonlyArray<MailMessageSummary> = messages.slice(start, start + largestBatch);
      try {
        await this.gmail.postWithoutAnswer('/messages/batchModify', {
          ids: chunk.map((message: MailMessageSummary): string => message.id),
          addLabelIds: add,
          removeLabelIds: remove,
        });
        outcomes.push(...chunk.map((message: MailMessageSummary): BatchOutcome => ({ message, newId: message.id })));
      } catch {
        outcomes.push(...chunk.map((message: MailMessageSummary): BatchOutcome => ({ message, newId: undefined })));
      }
    }
    return outcomes;
  }

  private async modify(
    message: MailMessageSummary,
    add: ReadonlyArray<string>,
    remove: ReadonlyArray<string>,
  ): Promise<void> {
    await this.gmail.postWithoutAnswer(`/messages/${encodeURIComponent(message.id)}/modify`, {
      addLabelIds: add,
      removeLabelIds: remove,
    });
  }

  // Gmail updates and deletes drafts by the draft's own id, not its message's: look it up.
  private async draftIdOf(messageId: MailMessageId): Promise<string | undefined> {
    let pageToken: string | undefined;
    for (let page: number = 0; page < maximumDraftPages; page++) {
      const token: string = pageToken === undefined ? '' : `&pageToken=${encodeURIComponent(pageToken)}`;
      const list: GmailDraftListDto = await this.gmail.get(`/drafts?maxResults=100${token}`, gmailDraftListSchema);
      const found: GmailDraftDto | undefined = list.drafts?.find(
        (draft: GmailDraftDto): boolean => draft.message.id === messageId,
      );
      if (found !== undefined) {
        return found.id;
      }
      pageToken = list.nextPageToken;
      if (pageToken === undefined) {
        return undefined;
      }
    }
    return undefined;
  }

  // A search of every folder lists each message under the first folder it is in.
  private anyFolder(): MailFolder {
    return {
      accountId: this.account.id,
      id: anyFolderId,
      name: '',
      role: MailFolderRole.Other,
      unreadCount: 0,
      totalCount: 0,
    };
  }

  private boundary(): string {
    return `orbit-${randomBytes(12).toString('hex')}`;
  }

  private encode(mime: string): string {
    return Buffer.from(mime, 'utf8').toString('base64url');
  }

  private async compose(
    mail: OutgoingMail,
    original: MailMessageSummary | undefined,
    attachments: ReadonlyArray<OutgoingAttachment>,
  ): Promise<GmailOutgoing> {
    // The compose window shows the quoted or forwarded original, so what is sent is what was seen.
    const text: string = outgoingText(mail);
    const html: string = outgoingHtml(mail);
    let inReplyTo: string | undefined;
    let references: string | undefined;
    if (original !== undefined && mail.mode !== ComposeMode.New) {
      const full: GmailMessageDto = await this.gmail.get(
        `/messages/${encodeURIComponent(original.id)}?format=full`,
        gmailMessageSchema,
      );
      const messageId: string = this.mapper.header(full, 'Message-ID');
      if (mail.mode !== ComposeMode.Forward && messageId !== '') {
        inReplyTo = messageId;
        references = `${this.mapper.header(full, 'References')} ${messageId}`.trim();
      }
    }
    const raw: string = buildMimeMessage({
      from: { name: this.account.displayName, address: this.account.email },
      to: mail.to,
      cc: mail.cc,
      bcc: mail.bcc,
      subject: mail.subject,
      text,
      html,
      date: new Date(this.now()),
      inReplyTo,
      references,
      attachments,
      boundary: this.boundary(),
    });
    return {
      mime: raw,
      threadId: original === undefined || mail.mode === ComposeMode.Forward ? undefined : original.threadId,
    };
  }
}
