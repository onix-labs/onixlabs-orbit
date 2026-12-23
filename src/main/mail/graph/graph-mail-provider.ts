import { randomBytes } from 'node:crypto';

import type { AttachmentWriter } from '../providers/attachment-writer';
import { attachmentPieceBytes } from '../providers/attachment-piece-bytes';
import type { HttpResponse } from '../../net/http-response';
import { totalOfRange } from './total-of-range';
import type { MailAttachment } from '@shared/mail/mail-attachment';
import type { Account } from '@shared/accounts/account';
import { ComposeMode } from '@shared/mail/compose-mode';
import { isMailFolderId } from '@shared/mail/is-mail-folder-id';
import { isMailMessageId } from '@shared/mail/is-mail-message-id';
import type { MailAddress } from '@shared/mail/mail-address';
import type { MailAttachmentId } from '@shared/mail/mail-attachment-id';
import type { MailFolder } from '@shared/mail/mail-folder';
import type { MailFolderId } from '@shared/mail/mail-folder-id';
import type { MailSearchFilters } from '@shared/mail/mail-search-filters';
import { MailFolderRole } from '@shared/mail/mail-folder-role';
import type { MailMessageId } from '@shared/mail/mail-message-id';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import { outgoingHtml } from '@shared/mail/outgoing-html';
import type { OutgoingMail } from '@shared/mail/outgoing-mail';
import { renderMailMarkdown } from '@shared/mail/render-mail-markdown';

import { HttpMethod } from '../../net/http-method';
import { UnexpectedResponseError } from '../../net/unexpected-response-error';
import { buildMimeMessage } from '../compose/build-mime-message';
import type { OutgoingAttachment } from '../compose/outgoing-attachment';
import type { CalendarMessage } from '../cross-part/calendar-message';
import { ItipMethod } from '@shared/calendar/ical/itip-method';
import { MailNotFoundError } from '../errors/mail-not-found-error';
import { MailUnsupportedError } from '../errors/mail-unsupported-error';
import type { AttachmentContent } from '../providers/attachment-content';
import type { FetchedMessage } from '../providers/fetched-message';
import type { FolderSyncPage } from '../providers/folder-sync-page';
import { MailProvider } from '../providers/mail-provider';
import type { GraphAttachmentContentDto } from './dto/graph-attachment-content-dto';
import { graphAttachmentContentSchema } from './dto/graph-attachment-content-schema';
import type { GraphFolderDto } from './dto/graph-folder-dto';
import type { GraphInlineAttachmentDto } from './dto/graph-inline-attachment-dto';
import { graphInlineAttachmentPageSchema } from './dto/graph-inline-attachment-page-schema';
import type { InlinePart } from '../providers/inline-part';
import { inlinePictureLimits } from '../providers/inline-picture-limits';
import type { GraphFolderPageDto } from './dto/graph-folder-page-dto';
import { graphFolderPageSchema } from './dto/graph-folder-page-schema';
import type { GraphIdDto } from './dto/graph-id-dto';
import type { GraphIdPageDto } from './dto/graph-id-page-dto';
import { graphIdSchema } from './dto/graph-id-schema';
import { graphIdPageSchema } from './dto/graph-id-page-schema';
import type { GraphMessageDto } from './dto/graph-message-dto';
import type { GraphMessagePageDto } from './dto/graph-message-page-dto';
import { graphMessagePageSchema } from './dto/graph-message-page-schema';
import { graphMessageSchema } from './dto/graph-message-schema';
import type { GraphClient } from './graph-client';
import type { MailReport } from '../providers/mail-report';
import type { OlderPage } from '../providers/older-page';
import { isWithinDays } from '../search/is-within-days';
import { buildGraphSearch } from '../search/build-graph-search';
import type { SearchHits } from '../providers/search-hits';
import type { BatchOutcome } from '../providers/batch-outcome';
import type { GraphBatchResponseItemDto } from './dto/graph-batch-response-item-dto';
import type { GraphBatchRequest } from './graph-batch-request';
import { GraphMessageMapper } from './graph-message-mapper';
import { runGraphBatch } from './run-graph-batch';
import type { GraphAttachmentUploader } from './graph-attachment-uploader';

const messageSelect: string =
  'id,conversationId,subject,bodyPreview,from,toRecipients,receivedDateTime,isRead,flag,hasAttachments,parentFolderId,inferenceClassification';
const folderSelect: string = 'id,displayName,unreadItemCount,totalItemCount,childFolderCount';

/** Graph's well-known folder names, and what each is for. */
const wellKnownFolders: ReadonlyArray<readonly [string, MailFolderRole]> = [
  ['inbox', MailFolderRole.Inbox],
  ['drafts', MailFolderRole.Drafts],
  ['sentitems', MailFolderRole.Sent],
  ['archive', MailFolderRole.Archive],
  ['junkemail', MailFolderRole.Junk],
  ['deleteditems', MailFolderRole.Trash],
];

const roleOrder: ReadonlyArray<MailFolderRole> = [
  MailFolderRole.Inbox,
  MailFolderRole.Drafts,
  MailFolderRole.Sent,
  MailFolderRole.Archive,
  MailFolderRole.Junk,
  MailFolderRole.Trash,
  MailFolderRole.Other,
];

/** How far back the first sync of a folder reaches: the cache holds recent mail, not all of it. */
const firstSyncDays: number = 30;

/** At most this many folders have their subfolders listed, at every level together. */
const maximumParents: number = 200;
/** Exchange's deferred send time (PidTagDeferredSendTime). */
const deferredSendTime: string = 'SystemTime 0x3FEF';
/** Orbit's own property naming a message it scheduled, to find it in the Outbox. */
const orbitScheduleProperty: string = 'String {3f0b1c8e-2a4d-4f63-9a51-6d1e0c7b9e22} Name OrbitScheduleId';
/** At most this many folders are listed from one mailbox. */
const maximumFolders: number = 1000;
/** Where a folder moved to the top level goes: Graph's name for the root of the mailbox. */
const mailboxRoot: string = 'msgfolderroot';

/** At most this many pages of folders are read from one list. */
const maximumFolderPages: number = 10;

function recipients(addresses: ReadonlyArray<MailAddress>): ReadonlyArray<unknown> {
  return addresses.map((address: MailAddress): unknown => ({
    emailAddress: { name: address.name === '' ? address.address : address.name, address: address.address },
  }));
}

/**
 * {@link MailProvider} over Microsoft Graph, for Outlook.com and Microsoft 365. Folders sync with
 * delta queries, so after the first sync only changes are fetched.
 */
export class GraphMailProvider extends MailProvider {
  private readonly mapper: GraphMessageMapper = new GraphMessageMapper();
  private roles: ReadonlyMap<string, MailFolderRole> | undefined = undefined;

  public constructor(
    private readonly graph: GraphClient,
    private readonly account: Account,
    private readonly now: () => number,
    private readonly uploader: GraphAttachmentUploader,
    private readonly warn: (message: string, error: unknown) => void = (): void => undefined,
  ) {
    super();
  }

  public async listFolders(): Promise<ReadonlyArray<MailFolder>> {
    const roles: ReadonlyMap<string, MailFolderRole> = await this.folderRoles();
    const top: ReadonlyArray<GraphFolderDto> = await this.folderPages(
      `/me/mailFolders?$top=100&$select=${folderSelect}`,
    );
    const folders: Array<MailFolder> = [];
    // Every level, breadth first: the list grows as it is walked, so subfolders are walked in turn.
    const queue: Array<readonly [GraphFolderDto, MailFolderId | undefined]> = top.map(
      (dto: GraphFolderDto): readonly [GraphFolderDto, MailFolderId | undefined] => [dto, undefined],
    );
    let parents: number = 0;
    for (const [dto, parentId] of queue) {
      const shown: ReadonlyArray<MailFolder> = this.toFolder(dto, roles, parentId);
      folders.push(...shown);
      const id: MailFolderId | undefined = shown[0]?.id;
      if (
        id !== undefined &&
        (dto.childFolderCount ?? 0) > 0 &&
        parents++ < maximumParents &&
        queue.length < maximumFolders
      ) {
        const children: ReadonlyArray<GraphFolderDto> = await this.folderPages(
          `/me/mailFolders/${encodeURIComponent(dto.id)}/childFolders?$top=100&$select=${folderSelect}`,
        );
        queue.push(
          ...children.map((child: GraphFolderDto): readonly [GraphFolderDto, MailFolderId | undefined] => [child, id]),
        );
      }
    }
    return folders
      .map((folder: MailFolder, index: number): readonly [MailFolder, number] => [folder, index])
      .sort(
        ([a, ai]: readonly [MailFolder, number], [b, bi]: readonly [MailFolder, number]): number =>
          roleOrder.indexOf(a.role) - roleOrder.indexOf(b.role) || ai - bi,
      )
      .map(([folder]: readonly [MailFolder, number]): MailFolder => folder);
  }

  public async syncFolder(folder: MailFolder, cursor: string | undefined): Promise<FolderSyncPage> {
    let page: GraphMessagePageDto;
    let restarted: boolean = false;
    try {
      page = await this.deltaPage(folder, cursor);
    } catch (error: unknown) {
      // An expired or unknown delta token answers 410 Gone (syncStateNotFound): start the folder
      // over with a fresh delta query, as Graph's delta guidance asks.
      if (cursor === undefined || !(error instanceof UnexpectedResponseError) || error.status !== 410) {
        throw error;
      }
      page = await this.deltaPage(folder, undefined);
      restarted = true;
    }
    const changed: Array<MailMessageSummary> = [];
    const removed: Array<MailMessageId> = [];
    for (const item of page.value) {
      if (item['@removed'] !== undefined) {
        if (isMailMessageId(item.id)) {
          removed.push(item.id);
        }
        continue;
      }
      const summary: MailMessageSummary | undefined =
        this.mapper.toSummary(this.account.id, item, folder.id) ?? (await this.fetchSummary(item.id, folder.id));
      if (summary?.folderId === folder.id) {
        changed.push(summary);
      }
    }
    const next: string | undefined = page['@odata.nextLink'];
    return {
      changed,
      removed,
      replacesAll: restarted,
      cursor: next ?? page['@odata.deltaLink'],
      hasMore: next !== undefined,
    };
  }

  public async fetchOlder(
    folder: MailFolder,
    cursor: string | undefined,
    before: string | undefined,
  ): Promise<OlderPage> {
    const filter: string =
      before === undefined ? '' : `&$filter=${encodeURIComponent(`receivedDateTime lt ${before}`)}`;
    // Paging links are followed only to Graph itself (GraphClient checks), so the token goes nowhere else.
    const page: GraphMessagePageDto = await this.graph.get(
      cursor ??
        `/me/mailFolders/${encodeURIComponent(folder.id)}/messages?$select=${messageSelect}&$orderby=receivedDateTime desc&$top=50${filter}`,
      graphMessagePageSchema,
    );
    const messages: ReadonlyArray<MailMessageSummary> = page.value.flatMap(
      (item: GraphMessageDto): ReadonlyArray<MailMessageSummary> => {
        const summary: MailMessageSummary | undefined = this.mapper.toSummary(this.account.id, item, folder.id);
        return summary === undefined ? [] : [summary];
      },
    );
    return { messages, cursor: page['@odata.nextLink'] };
  }

  public async searchServer(
    query: string,
    filters: MailSearchFilters | undefined,
    folder: MailFolder | undefined,
    limit: number,
  ): Promise<SearchHits> {
    const scope: string =
      folder === undefined ? '/me/messages' : `/me/mailFolders/${encodeURIComponent(folder.id)}/messages`;
    // Filters applied to what Graph finds would leave few of a short page, so a long one is asked for.
    const isNarrowedHere: boolean =
      filters?.isUnread === true ||
      filters?.isFlagged === true ||
      filters?.after !== undefined ||
      filters?.before !== undefined;
    const page: GraphMessagePageDto = await this.graph.get(
      `${scope}?$search=${encodeURIComponent(buildGraphSearch(query, filters))}&$top=${String(isNarrowedHere ? 250 : Math.min(limit, 250))}&$select=${messageSelect}`,
      graphMessagePageSchema,
    );
    // Graph can't search by read or flag state, so those filters apply to what it found.
    const messages: ReadonlyArray<MailMessageSummary> = page.value
      .flatMap((item: GraphMessageDto): ReadonlyArray<MailMessageSummary> => {
        const folderId: string = item.parentFolderId ?? '';
        const summary: MailMessageSummary | undefined = isMailFolderId(folderId)
          ? this.mapper.toSummary(this.account.id, item, folderId)
          : undefined;
        return summary === undefined ? [] : [summary];
      })
      .filter(
        (summary: MailMessageSummary): boolean =>
          (filters?.isUnread !== true || !summary.isRead) &&
          (filters?.isFlagged !== true || summary.isFlagged) &&
          isWithinDays(summary.receivedAt, filters),
      )
      .slice(0, limit);
    return { messages };
  }

  public async getMessage(summary: MailMessageSummary): Promise<FetchedMessage> {
    const dto: GraphMessageDto = await this.graph.get(
      `/me/messages/${encodeURIComponent(summary.id)}?$select=${messageSelect},body,ccRecipients,replyTo,internetMessageHeaders&$expand=attachments($select=id,name,contentType,size,isInline)`,
      graphMessageSchema,
      { prefer: 'outlook.body-content-type="html"' },
    );
    return this.mapper.toFetched(summary, dto);
  }

  public async getAttachment(messageId: MailMessageId, attachmentId: MailAttachmentId): Promise<AttachmentContent> {
    const dto: GraphAttachmentContentDto = await this.graph.get(
      `/me/messages/${encodeURIComponent(messageId)}/attachments/${encodeURIComponent(attachmentId)}`,
      graphAttachmentContentSchema,
    );
    if (dto.contentBytes === undefined || dto.contentBytes === null) {
      throw new MailUnsupportedError('This attachment is not a file (it may be another email), so it cannot be saved.');
    }
    return {
      name: dto.name ?? 'attachment',
      contentType: dto.contentType ?? 'application/octet-stream',
      bytes: Buffer.from(dto.contentBytes, 'base64'),
    };
  }

  // Graph gives a file attachment's raw content at `$value`, and answers ranges of it, so a large file
  // comes four megabytes at a time. A service that sends the whole file anyway is still written in turn.
  public override async downloadAttachment(
    messageId: MailMessageId,
    attachment: MailAttachment,
    write: AttachmentWriter,
    signal: AbortSignal,
  ): Promise<void> {
    const path: string = `/me/messages/${encodeURIComponent(messageId)}/attachments/${encodeURIComponent(attachment.id)}/$value`;
    let start: number = 0;
    for (;;) {
      signal.throwIfAborted();
      const end: number = start + attachmentPieceBytes - 1;
      const answer: HttpResponse = await this.graph.getBytes(
        path,
        { range: `bytes=${String(start)}-${String(end)}` },
        signal,
      );
      const piece: Uint8Array = answer.bytes ?? new Uint8Array();
      await write(piece);
      const total: number | undefined = totalOfRange(answer.headers.get('content-range'));
      start += piece.length;
      // A whole answer (200), an empty piece or the last range ends it.
      if (answer.status !== 206 || piece.length === 0 || total === undefined || start >= total) {
        return;
      }
    }
  }

  public override async getSource(message: MailMessageSummary): Promise<string> {
    return this.graph.getText(`/me/messages/${encodeURIComponent(message.id)}/$value`);
  }

  // Graph names a picture's Content-ID only on the attachment itself, so the inline ones are listed
  // with their bytes in one request rather than fetched one by one.
  public override async inlineParts(
    message: MailMessageSummary,
    _attachments: ReadonlyArray<MailAttachment>,
  ): Promise<ReadonlyArray<InlinePart>> {
    const page: { readonly value: ReadonlyArray<GraphInlineAttachmentDto> } = await this.graph.get(
      `/me/messages/${encodeURIComponent(message.id)}/attachments?$filter=isInline eq true&$top=${String(inlinePictureLimits.count)}`,
      graphInlineAttachmentPageSchema,
    );
    return page.value.flatMap((dto: GraphInlineAttachmentDto): ReadonlyArray<InlinePart> => {
      const contentId: string = (dto.contentId ?? '').trim().replace(/^<|>$/g, '');
      const isSmall: boolean = (dto.size ?? 0) <= inlinePictureLimits.eachBytes;
      return contentId === '' || typeof dto.contentBytes !== 'string' || !isSmall
        ? []
        : [{ contentId: contentId.slice(0, 256), bytes: Buffer.from(dto.contentBytes, 'base64') }];
    });
  }

  public async send(
    mail: OutgoingMail,
    original: MailMessageSummary | undefined,
    attachments: ReadonlyArray<OutgoingAttachment> = [],
  ): Promise<void> {
    const html: string = outgoingHtml(mail);
    const isNew: boolean = mail.mode === ComposeMode.New || original === undefined;
    if (isNew && attachments.length === 0) {
      await this.graph.postWithoutAnswer('/me/sendMail', {
        message: this.draftBody(mail, html),
        saveToSentItems: true,
      });
      return;
    }
    // Graph's reply and forward take the text as `comment`, which it may treat as plain text and
    // which ignores an edited subject; and files over 3 MB can only be added to a draft. So the
    // message is made as a draft, given its subject, HTML body and files, then sent; a draft left
    // by a failed send is deleted.
    const draftId: MailMessageId = await this.createDraft(mail, original, html, attachments);
    try {
      await this.graph.postWithoutAnswer(`/me/messages/${encodeURIComponent(draftId)}/send`, {});
    } catch (error: unknown) {
      await this.discardDraft(draftId);
      throw error;
    }
  }

  public override readonly canScheduleSend: boolean = true;

  // Exchange holds a message in the Outbox until its deferred send time (PidTagDeferredSendTime),
  // so it goes with Orbit closed. Orbit's own property names it, to find it again to cancel.
  public override async scheduleSend(
    mail: OutgoingMail,
    original: MailMessageSummary | undefined,
    attachments: ReadonlyArray<OutgoingAttachment>,
    scheduleId: string,
  ): Promise<void> {
    const draftId: MailMessageId = await this.createDraft(mail, original, outgoingHtml(mail), attachments);
    try {
      await this.graph.patch(`/me/messages/${encodeURIComponent(draftId)}`, {
        singleValueExtendedProperties: [
          { id: deferredSendTime, value: mail.sendAt ?? new Date(this.now()).toISOString() },
          { id: orbitScheduleProperty, value: scheduleId },
        ],
      });
      await this.graph.postWithoutAnswer(`/me/messages/${encodeURIComponent(draftId)}/send`, {});
    } catch (error: unknown) {
      await this.discardDraft(draftId);
      throw error;
    }
  }

  public override async cancelScheduledSend(scheduleId: string): Promise<boolean> {
    const filter: string = `singleValueExtendedProperties/Any(ep: ep/id eq '${orbitScheduleProperty}' and ep/value eq '${scheduleId}')`;
    const page: GraphIdPageDto = await this.graph.get(
      `/me/mailFolders/outbox/messages?$filter=${encodeURIComponent(filter)}&$select=id`,
      graphIdPageSchema,
    );
    for (const message of page.value) {
      await this.graph.delete(`/me/messages/${encodeURIComponent(message.id)}`);
    }
    return page.value.length > 0;
  }

  public async sendCalendarMessage(message: CalendarMessage): Promise<void> {
    // Sent as a whole message, so the calendar is the third alternative to the text and HTML (RFC
    // 6047), which mail apps show as an invitation; Graph's JSON can only attach it as a file.
    const mime: string = buildMimeMessage({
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
      messageId: this.newMessageId(),
      boundary: `orbit-${randomBytes(12).toString('hex')}`,
    });
    try {
      // Graph keeps a copy of a message sent as MIME in Sent Items.
      await this.graph.postMime('/me/sendMail', mime);
      return;
    } catch (error: unknown) {
      // A refusal of the message itself (an account that won't take MIME) is answered by sending
      // it the other way; sign-in, throttling and network failures are not.
      if (!(error instanceof UnexpectedResponseError) || error.status < 400 || error.status >= 500) {
        throw error;
      }
      this.warn(
        `Microsoft Graph refused an invitation as MIME (${String(error.status)}); sending it as a file.`,
        error,
      );
    }
    await this.sendCalendarAttachment(message);
  }

  // The calendar as an attachment with the iTIP method in its type, which Outlook, Google Calendar
  // and Apple Calendar read, though some mail apps show it as a file rather than an invitation.
  private async sendCalendarAttachment(message: CalendarMessage): Promise<void> {
    await this.graph.postWithoutAnswer('/me/sendMail', {
      message: {
        subject: message.subject,
        body: { contentType: 'Text', content: message.text },
        toRecipients: recipients(message.to),
        attachments: [
          {
            '@odata.type': '#microsoft.graph.fileAttachment',
            name: message.method === ItipMethod.Reply ? 'reply.ics' : 'invite.ics',
            contentType: `text/calendar; method=${message.method}; charset=UTF-8`,
            contentBytes: Buffer.from(message.ics, 'utf8').toString('base64'),
          },
        ],
      },
      saveToSentItems: true,
    });
  }

  private newMessageId(): string {
    const domain: string = this.account.email
      .slice(this.account.email.lastIndexOf('@') + 1)
      .replace(/[^A-Za-z0-9.-]/g, '');
    return `<${randomBytes(16).toString('hex')}@${domain === '' ? 'orbit.invalid' : domain}>`;
  }

  public async saveDraft(
    mail: OutgoingMail,
    original: MailMessageSummary | undefined,
    attachments: ReadonlyArray<OutgoingAttachment> = [],
  ): Promise<MailMessageId> {
    return this.createDraft(mail, original, outgoingHtml(mail), attachments);
  }

  public async updateDraft(
    draftId: MailMessageId,
    mail: OutgoingMail,
    original: MailMessageSummary | undefined,
    attachments: ReadonlyArray<OutgoingAttachment> = [],
  ): Promise<MailMessageId> {
    try {
      await this.graph.patch(`/me/messages/${encodeURIComponent(draftId)}`, this.draftBody(mail, outgoingHtml(mail)));
    } catch (error: unknown) {
      if (error instanceof MailNotFoundError) {
        return this.saveDraft(mail, original, attachments);
      }
      throw error;
    }
    await this.removeAttachments(draftId);
    await this.uploader.addAll(draftId, attachments);
    return draftId;
  }

  public async deleteDraft(draftId: MailMessageId): Promise<void> {
    try {
      await this.graph.delete(`/me/messages/${encodeURIComponent(draftId)}`);
    } catch (error: unknown) {
      if (!(error instanceof MailNotFoundError)) {
        throw error;
      }
    }
  }

  public async move(message: MailMessageSummary, destination: MailFolderId): Promise<MailMessageId> {
    const moved: GraphIdDto = await this.graph.post(
      `/me/messages/${encodeURIComponent(message.id)}/move`,
      { destinationId: destination },
      graphIdSchema,
    );
    return this.messageId(moved.id);
  }

  public override async moveMany(
    messages: ReadonlyArray<MailMessageSummary>,
    destination: MailFolderId,
  ): Promise<ReadonlyArray<BatchOutcome>> {
    return this.moveInBatches(messages, destination);
  }

  // Outlook moves a message it is told about. A mailbox that takes no reports has it moved all the same.
  public override async reportMany(
    messages: ReadonlyArray<MailMessageSummary>,
    report: MailReport,
    destination: MailFolderId,
  ): Promise<ReadonlyArray<BatchOutcome>> {
    const reported: ReadonlyArray<BatchOutcome> = await this.changeIdsInBatches(messages, 'reportMessage', {
      IsMessageMoveRequested: true,
      ReportAction: report,
    });
    const refused: ReadonlyArray<MailMessageSummary> = reported
      .filter((outcome: BatchOutcome): boolean => outcome.newId === undefined)
      .map((outcome: BatchOutcome): MailMessageSummary => outcome.message);
    return refused.length === 0
      ? reported
      : [
          ...reported.filter((outcome: BatchOutcome): boolean => outcome.newId !== undefined),
          ...(await this.moveInBatches(refused, destination)),
        ];
  }

  public override async archiveMany(messages: ReadonlyArray<MailMessageSummary>): Promise<ReadonlyArray<BatchOutcome>> {
    return this.moveInBatches(messages, 'archive');
  }

  public override async setReadMany(
    messages: ReadonlyArray<MailMessageSummary>,
    isRead: boolean,
  ): Promise<ReadonlyArray<BatchOutcome>> {
    return this.patchInBatches(messages, { isRead });
  }

  public override async setFlaggedMany(
    messages: ReadonlyArray<MailMessageSummary>,
    isFlagged: boolean,
  ): Promise<ReadonlyArray<BatchOutcome>> {
    return this.patchInBatches(messages, { flag: { flagStatus: isFlagged ? 'flagged' : 'notFlagged' } });
  }

  public async archive(message: MailMessageSummary): Promise<MailMessageId> {
    const moved: GraphIdDto = await this.graph.post(
      `/me/messages/${encodeURIComponent(message.id)}/move`,
      { destinationId: 'archive' },
      graphIdSchema,
    );
    return this.messageId(moved.id);
  }

  public async setRead(message: MailMessageSummary, isRead: boolean): Promise<void> {
    await this.graph.patch(`/me/messages/${encodeURIComponent(message.id)}`, { isRead });
  }

  public async setFlagged(message: MailMessageSummary, isFlagged: boolean): Promise<void> {
    await this.graph.patch(`/me/messages/${encodeURIComponent(message.id)}`, {
      flag: { flagStatus: isFlagged ? 'flagged' : 'notFlagged' },
    });
  }

  public async deletePermanently(message: MailMessageSummary): Promise<void> {
    await this.graph.delete(`/me/messages/${encodeURIComponent(message.id)}`);
  }

  private async deltaPage(folder: MailFolder, cursor: string | undefined): Promise<GraphMessagePageDto> {
    const headers: Readonly<Record<string, string>> = { prefer: 'odata.maxpagesize=50' };
    if (cursor !== undefined) {
      return this.graph.get(cursor, graphMessagePageSchema, headers);
    }
    const start: string = `/me/mailFolders/${encodeURIComponent(folder.id)}/messages/delta?$select=${messageSelect}`;
    const since: string = new Date(this.now() - firstSyncDays * 86_400_000).toISOString();
    try {
      return await this.graph.get(
        `${start}&$filter=${encodeURIComponent(`receivedDateTime ge ${since}`)}`,
        graphMessagePageSchema,
        headers,
      );
    } catch (error: unknown) {
      // Should a mailbox refuse the date filter on a delta query, sync the folder without it.
      if (error instanceof UnexpectedResponseError && error.status === 400) {
        return this.graph.get(start, graphMessagePageSchema, headers);
      }
      throw error;
    }
  }

  private async folderPages(path: string): Promise<ReadonlyArray<GraphFolderDto>> {
    const folders: Array<GraphFolderDto> = [];
    let next: string | undefined = path;
    for (let page: number = 0; next !== undefined && page < maximumFolderPages; page++) {
      const body: GraphFolderPageDto = await this.graph.get(next, graphFolderPageSchema);
      folders.push(...body.value);
      next = body['@odata.nextLink'];
    }
    return folders;
  }

  private async folderRoles(): Promise<ReadonlyMap<string, MailFolderRole>> {
    if (this.roles !== undefined) {
      return this.roles;
    }
    const roles: Map<string, MailFolderRole> = new Map<string, MailFolderRole>();
    for (const [name, role] of wellKnownFolders) {
      try {
        const folder: GraphIdDto = await this.graph.get(`/me/mailFolders/${name}?$select=id`, graphIdSchema);
        roles.set(folder.id, role);
      } catch (error: unknown) {
        // Not every mailbox has every well-known folder (an account may have no Archive).
        if (!(error instanceof MailNotFoundError)) {
          throw error;
        }
      }
    }
    this.roles = roles;
    return roles;
  }

  private toFolder(
    dto: GraphFolderDto,
    roles: ReadonlyMap<string, MailFolderRole>,
    parentId: MailFolderId | undefined,
  ): ReadonlyArray<MailFolder> {
    if (!isMailFolderId(dto.id)) {
      return [];
    }
    return [
      {
        accountId: this.account.id,
        id: dto.id,
        name: dto.displayName ?? 'Folder',
        role: roles.get(dto.id) ?? MailFolderRole.Other,
        unreadCount: Math.max(0, dto.unreadItemCount ?? 0),
        totalCount: Math.max(0, dto.totalItemCount ?? 0),
        ...(parentId === undefined ? {} : { parentId }),
      },
    ];
  }

  public override async createFolder(name: string, parent: MailFolder | undefined): Promise<void> {
    const path: string =
      parent === undefined ? '/me/mailFolders' : `/me/mailFolders/${encodeURIComponent(parent.id)}/childFolders`;
    await this.graph.post(path, { displayName: name }, graphIdSchema);
  }

  public override async renameFolder(folder: MailFolder, name: string): Promise<void> {
    await this.graph.patch(`/me/mailFolders/${encodeURIComponent(folder.id)}`, { displayName: name });
  }

  public override async moveFolder(folder: MailFolder, parent: MailFolder | undefined): Promise<void> {
    await this.graph.post(
      `/me/mailFolders/${encodeURIComponent(folder.id)}/move`,
      { destinationId: parent?.id ?? mailboxRoot },
      graphIdSchema,
    );
  }

  // Exchange deletes the folders inside with it, and keeps the lot in Deleted Items for a while.
  public override async deleteFolder(folder: MailFolder): Promise<void> {
    await this.graph.delete(`/me/mailFolders/${encodeURIComponent(folder.id)}`);
  }

  private async fetchSummary(id: string, folder: MailFolderId): Promise<MailMessageSummary | undefined> {
    try {
      const dto: GraphMessageDto = await this.graph.get(
        `/me/messages/${encodeURIComponent(id)}?$select=${messageSelect}`,
        graphMessageSchema,
      );
      return this.mapper.toSummary(this.account.id, dto, folder);
    } catch (error: unknown) {
      if (error instanceof MailNotFoundError) {
        return undefined;
      }
      throw error;
    }
  }

  private draftBody(mail: OutgoingMail, html: string): unknown {
    return {
      subject: mail.subject,
      body: { contentType: 'HTML', content: html },
      toRecipients: recipients(mail.to),
      ccRecipients: recipients(mail.cc),
      bccRecipients: recipients(mail.bcc),
    };
  }

  // A new message, reply or forward as a draft in Drafts, with its files.
  private async createDraft(
    mail: OutgoingMail,
    original: MailMessageSummary | undefined,
    html: string,
    attachments: ReadonlyArray<OutgoingAttachment>,
  ): Promise<MailMessageId> {
    const draftId: MailMessageId =
      mail.mode === ComposeMode.New || original === undefined
        ? this.messageId((await this.graph.post('/me/messages', this.draftBody(mail, html), graphIdSchema)).id)
        : await this.createAnswerDraft(mail, original, html);
    try {
      await this.uploader.addAll(draftId, attachments);
    } catch (error: unknown) {
      await this.discardDraft(draftId);
      throw error;
    }
    return draftId;
  }

  // A reply or forward as a draft in Drafts: Microsoft quotes the original and keeps the thread's
  // headers; Orbit sets the subject, the recipients and the body above the quote.
  private async createAnswerDraft(
    mail: OutgoingMail,
    original: MailMessageSummary,
    html: string,
  ): Promise<MailMessageId> {
    const draft: GraphIdDto = await this.graph.post(
      `/me/messages/${encodeURIComponent(original.id)}/${this.draftAction(mail.mode)}`,
      {},
      graphIdSchema,
    );
    const draftId: MailMessageId = this.messageId(draft.id);
    try {
      // The body is what the compose window showed, the original quoted in it; Microsoft's own
      // quote, and the files it copied onto a forward, give way to it and to the files kept.
      await this.graph.patch(`/me/messages/${encodeURIComponent(draftId)}`, this.draftBody(mail, html));
      await this.removeAttachments(draftId);
    } catch (error: unknown) {
      await this.discardDraft(draftId);
      throw error;
    }
    return draftId;
  }

  // Moves twenty to a request; each moved message answers its new id.
  private async moveInBatches(
    messages: ReadonlyArray<MailMessageSummary>,
    destination: string,
  ): Promise<ReadonlyArray<BatchOutcome>> {
    return this.changeIdsInBatches(messages, 'move', { destinationId: destination });
  }

  // Runs an action that moves each message and answers with it, by its new id.
  private async changeIdsInBatches(
    messages: ReadonlyArray<MailMessageSummary>,
    action: string,
    body: unknown,
  ): Promise<ReadonlyArray<BatchOutcome>> {
    const answers: ReadonlyArray<GraphBatchResponseItemDto> = await runGraphBatch(
      this.graph,
      messages.map((message: MailMessageSummary): GraphBatchRequest => ({
        method: HttpMethod.Post,
        url: `/me/messages/${encodeURIComponent(message.id)}/${action}`,
        body,
      })),
    );
    return messages.map((message: MailMessageSummary, index: number): BatchOutcome => {
      const answer: GraphBatchResponseItemDto | undefined = answers[index];
      const moved: unknown = answer?.body;
      const id: unknown = typeof moved === 'object' && moved !== null && 'id' in moved ? moved.id : undefined;
      return {
        message,
        newId: answer !== undefined && answer.status < 300 && isMailMessageId(id) ? id : undefined,
      };
    });
  }

  private async patchInBatches(
    messages: ReadonlyArray<MailMessageSummary>,
    change: unknown,
  ): Promise<ReadonlyArray<BatchOutcome>> {
    const answers: ReadonlyArray<GraphBatchResponseItemDto> = await runGraphBatch(
      this.graph,
      messages.map((message: MailMessageSummary): GraphBatchRequest => ({
        method: HttpMethod.Patch,
        url: `/me/messages/${encodeURIComponent(message.id)}`,
        body: change,
      })),
    );
    return messages.map((message: MailMessageSummary, index: number): BatchOutcome => ({
      message,
      newId: (answers[index]?.status ?? 0) < 300 && (answers[index]?.status ?? 0) >= 200 ? message.id : undefined,
    }));
  }

  private async removeAttachments(draftId: MailMessageId): Promise<void> {
    const attached: GraphIdPageDto = await this.graph.get(
      `/me/messages/${encodeURIComponent(draftId)}/attachments?$select=id`,
      graphIdPageSchema,
    );
    for (const attachment of attached.value) {
      await this.graph.delete(
        `/me/messages/${encodeURIComponent(draftId)}/attachments/${encodeURIComponent(attachment.id)}`,
      );
    }
  }

  // Best effort: the send already failed, and its error is the one the user hears about.
  private async discardDraft(draftId: MailMessageId): Promise<void> {
    try {
      await this.graph.delete(`/me/messages/${encodeURIComponent(draftId)}`);
    } catch {
      // The draft stays in Drafts, where the user can see it and send or delete it themselves.
    }
  }

  private draftAction(mode: ComposeMode): string {
    return mode === ComposeMode.ReplyAll
      ? 'createReplyAll'
      : mode === ComposeMode.Forward
        ? 'createForward'
        : 'createReply';
  }

  private messageId(id: string): MailMessageId {
    if (!isMailMessageId(id)) {
      throw new MailNotFoundError('Microsoft Graph returned a message id Orbit cannot use.');
    }
    return id;
  }
}
