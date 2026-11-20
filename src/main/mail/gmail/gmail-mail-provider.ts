import { randomBytes } from 'node:crypto';

import type { Account } from '@shared/accounts/account';
import { ComposeMode } from '@shared/mail/compose-mode';
import { htmlToText } from '@shared/mail/html-to-text';
import { isMailFolderId } from '@shared/mail/is-mail-folder-id';
import { isMailMessageId } from '@shared/mail/is-mail-message-id';
import type { MailAttachmentId } from '@shared/mail/mail-attachment-id';
import { MailBodyKind } from '@shared/mail/mail-body-kind';
import type { MailFolder } from '@shared/mail/mail-folder';
import type { MailFolderId } from '@shared/mail/mail-folder-id';
import { MailFolderRole } from '@shared/mail/mail-folder-role';
import type { MailMessageId } from '@shared/mail/mail-message-id';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import type { OutgoingMail } from '@shared/mail/outgoing-mail';

import { buildMimeMessage } from '../compose/build-mime-message';
import type { CalendarReply } from '../cross-part/calendar-reply';
import { renderMailMarkdown } from '../compose/render-mail-markdown';
import { MailNotFoundError } from '../errors/mail-not-found-error';
import { mapWithConcurrency } from '../map-with-concurrency';
import type { AttachmentContent } from '../providers/attachment-content';
import type { FetchedMessage } from '../providers/fetched-message';
import type { FolderSyncPage } from '../providers/folder-sync-page';
import { MailProvider } from '../providers/mail-provider';
import type { GmailAttachmentDto } from './dto/gmail-attachment-dto';
import { gmailAttachmentSchema } from './dto/gmail-attachment-schema';
import type { GmailDraftDto } from './dto/gmail-draft-dto';
import { gmailDraftSchema } from './dto/gmail-draft-schema';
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

const metadata: string = 'format=metadata&metadataHeaders=From&metadataHeaders=To&metadataHeaders=Subject';
const firstSyncSize: number = 50;
const maximumLabels: number = 40;
const maximumHistoryPages: number = 5;

function changedIds(changes: ReadonlyArray<GmailHistoryChangeDto> | undefined): ReadonlyArray<string> {
  return (changes ?? []).map((change: GmailHistoryChangeDto): string => change.message.id);
}

/**
 * {@link MailProvider} over the Gmail API. Labels are shown as folders; a folder's first sync lists
 * its newest messages, and later syncs read the mailbox history from where the last one stopped.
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

  public async listFolders(): Promise<ReadonlyArray<MailFolder>> {
    const list: GmailLabelListDto = await this.gmail.get('/labels', gmailLabelListSchema);
    const kept: Array<GmailLabelDto> = (list.labels ?? [])
      .filter((label: GmailLabelDto): boolean => systemLabels.has(label.id) || label.type === 'user')
      .slice(0, maximumLabels);
    const detailed: ReadonlyArray<GmailLabelDto> = await mapWithConcurrency(
      kept,
      5,
      async (label: GmailLabelDto): Promise<GmailLabelDto> =>
        this.gmail.get(`/labels/${encodeURIComponent(label.id)}`, gmailLabelSchema),
    );
    const order: Array<string> = [...systemLabels.keys()];
    return detailed
      .flatMap((label: GmailLabelDto): ReadonlyArray<MailFolder> => {
        if (!isMailFolderId(label.id)) {
          return [];
        }
        const system: readonly [MailFolderRole, string] | undefined = systemLabels.get(label.id);
        return [
          {
            accountId: this.account.id,
            id: label.id,
            name: system?.[1] ?? label.name,
            role: system?.[0] ?? MailFolderRole.Other,
            unreadCount: Math.max(0, label.messagesUnread ?? 0),
            totalCount: Math.max(0, label.messagesTotal ?? 0),
          },
        ];
      })
      .sort((a: MailFolder, b: MailFolder): number => {
        const ai: number = order.indexOf(a.id);
        const bi: number = order.indexOf(b.id);
        return (ai < 0 ? order.length : ai) - (bi < 0 ? order.length : bi) || a.name.localeCompare(b.name);
      });
  }

  public async syncFolder(folder: MailFolder, cursor: string | undefined): Promise<FolderSyncPage> {
    if (cursor !== undefined) {
      try {
        return await this.syncFromHistory(folder, cursor);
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
    const list: GmailMessageListDto = await this.gmail.get(
      `/messages?labelIds=${encodeURIComponent(folder.id)}&maxResults=${String(firstSyncSize)}${spamOrTrash}`,
      gmailMessageListSchema,
    );
    const changed: ReadonlyArray<MailMessageSummary | undefined> = await mapWithConcurrency(
      list.messages ?? [],
      5,
      async (ref: GmailMessageRefDto): Promise<MailMessageSummary | undefined> => this.fetchSummary(ref.id, folder),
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

  public async getMessage(summary: MailMessageSummary): Promise<FetchedMessage> {
    const dto: GmailMessageDto = await this.gmail.get(
      `/messages/${encodeURIComponent(summary.id)}?format=full`,
      gmailMessageSchema,
    );
    return this.mapper.toFetched(summary, dto);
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

  public async send(mail: OutgoingMail, original: MailMessageSummary | undefined): Promise<void> {
    await this.gmail.postWithoutAnswer('/messages/send', await this.rawMessage(mail, original));
  }

  public async sendCalendarReply(reply: CalendarReply): Promise<void> {
    const raw: string = buildMimeMessage({
      from: { name: this.account.displayName, address: this.account.email },
      to: [reply.to],
      cc: [],
      bcc: [],
      subject: reply.subject,
      text: reply.text,
      html: renderMailMarkdown(reply.text),
      date: new Date(this.now()),
      calendarReply: reply.ics,
      boundary: `orbit-${randomBytes(12).toString('hex')}`,
    });
    await this.gmail.postWithoutAnswer('/messages/send', { raw: Buffer.from(raw, 'utf8').toString('base64url') });
  }

  public async saveDraft(mail: OutgoingMail, original: MailMessageSummary | undefined): Promise<MailMessageId> {
    const draft: GmailDraftDto = await this.gmail.post(
      '/drafts',
      { message: await this.rawMessage(mail, original) },
      gmailDraftSchema,
    );
    if (!isMailMessageId(draft.message.id)) {
      throw new MailNotFoundError('Gmail returned a draft id Orbit cannot use.');
    }
    return draft.message.id;
  }

  public async move(message: MailMessageSummary, destination: MailFolderId): Promise<MailMessageId> {
    if (destination === 'TRASH') {
      await this.gmail.postWithoutAnswer(`/messages/${encodeURIComponent(message.id)}/trash`, {});
    } else {
      await this.modify(message, [destination], [message.folderId]);
    }
    return message.id;
  }

  public async archive(message: MailMessageSummary): Promise<MailMessageId> {
    await this.modify(message, [], [...new Set<string>(['INBOX', message.folderId])]);
    return message.id;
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

  private async syncFromHistory(folder: MailFolder, cursor: string): Promise<FolderSyncPage> {
    const deleted: Set<string> = new Set<string>();
    const touched: Set<string> = new Set<string>();
    let historyId: string = cursor;
    let lastRecordId: string | undefined;
    let pageToken: string | undefined;
    for (let page: number = 0; page < maximumHistoryPages; page++) {
      const token: string = pageToken === undefined ? '' : `&pageToken=${encodeURIComponent(pageToken)}`;
      const history: GmailHistoryListDto = await this.gmail.get(
        `/history?startHistoryId=${encodeURIComponent(cursor)}&labelId=${encodeURIComponent(folder.id)}&maxResults=100${token}`,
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
        await this.fetchSummary(id, folder),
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

  // Answers `undefined` when the message is gone or no longer carries the folder's label.
  private async fetchSummary(id: string, folder: MailFolder): Promise<MailMessageSummary | undefined> {
    let dto: GmailMessageDto;
    try {
      dto = await this.gmail.get(`/messages/${encodeURIComponent(id)}?${metadata}`, gmailMessageSchema);
    } catch (error: unknown) {
      if (error instanceof MailNotFoundError) {
        return undefined;
      }
      throw error;
    }
    if (!(dto.labelIds ?? []).includes(folder.id)) {
      return undefined;
    }
    return this.mapper.toSummary(this.account.id, dto, folder.id);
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

  private async rawMessage(mail: OutgoingMail, original: MailMessageSummary | undefined): Promise<unknown> {
    let text: string = mail.body;
    let html: string = renderMailMarkdown(mail.body);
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
      if (mail.mode === ComposeMode.Forward) {
        const fetched: FetchedMessage = this.mapper.toFetched(original, full);
        const quoted: string =
          fetched.body.kind === MailBodyKind.Html ? htmlToText(fetched.body.content) : fetched.body.content;
        const heading: string = `---------- Forwarded message ----------\nFrom: ${original.from.name} <${original.from.address}>\nSubject: ${original.subject}\n\n`;
        text = `${text}\n\n${heading}${quoted}`;
        html = `${html}<br><blockquote>${renderMailMarkdown(`${heading}${quoted}`)}</blockquote>`;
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
      boundary: `orbit-${randomBytes(12).toString('hex')}`,
    });
    const encoded: string = Buffer.from(raw, 'utf8').toString('base64url');
    return original === undefined || mail.mode === ComposeMode.Forward
      ? { raw: encoded }
      : { raw: encoded, threadId: original.threadId };
  }
}
