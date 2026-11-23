import { MailCategory } from '@shared/mail/mail-category';
import type { MailUnsubscribe } from '@shared/mail/mail-unsubscribe';
import { parseListUnsubscribe } from '@shared/mail/parse-list-unsubscribe';
import type { AccountId } from '@shared/accounts/account-id';
import { isMailAttachmentId } from '@shared/mail/is-mail-attachment-id';
import { isMailFolderId } from '@shared/mail/is-mail-folder-id';
import { isMailMessageId } from '@shared/mail/is-mail-message-id';
import { isMailThreadId } from '@shared/mail/is-mail-thread-id';
import type { MailAddress } from '@shared/mail/mail-address';
import type { MailAttachment } from '@shared/mail/mail-attachment';
import type { MailBody } from '@shared/mail/mail-body';
import { MailBodyKind } from '@shared/mail/mail-body-kind';
import type { MailFolderId } from '@shared/mail/mail-folder-id';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';

import type { FetchedMessage } from '../providers/fetched-message';
import type { GraphAttachmentDto } from './dto/graph-attachment-dto';
import type { GraphMessageDto } from './dto/graph-message-dto';
import type { GraphRecipientDto } from './dto/graph-recipient-dto';

const maximumBody: number = 8 * 1024 * 1024;

/**
 * Turns Graph's messages into Orbit's. A message without the properties a summary needs (as a
 * delta query may send for a change) maps to `undefined`, and is fetched whole instead.
 */
export class GraphMessageMapper {
  public toSummary(
    accountId: AccountId,
    dto: GraphMessageDto,
    fallbackFolder: MailFolderId,
  ): MailMessageSummary | undefined {
    const folderId: string = dto.parentFolderId ?? fallbackFolder;
    const threadId: string = dto.conversationId ?? dto.id;
    if (
      dto.receivedDateTime === undefined ||
      dto.receivedDateTime === null ||
      !isMailMessageId(dto.id) ||
      !isMailFolderId(folderId) ||
      !isMailThreadId(threadId) ||
      Number.isNaN(Date.parse(dto.receivedDateTime))
    ) {
      return undefined;
    }
    return {
      accountId,
      id: dto.id,
      folderId,
      threadId,
      from: this.address(dto.from),
      to: this.addresses(dto.toRecipients),
      subject: dto.subject ?? '',
      preview: (dto.bodyPreview ?? '').slice(0, 1000),
      receivedAt: new Date(dto.receivedDateTime).toISOString(),
      isRead: dto.isRead ?? true,
      isFlagged: dto.flag?.flagStatus === 'flagged',
      hasAttachments: dto.hasAttachments ?? false,
      ...this.categoryOf(dto.inferenceClassification),
    };
  }

  // Outlook's Focused Inbox, where the account has it turned on.
  private categoryOf(classification: string | null | undefined): { readonly category?: MailCategory } {
    if (classification === 'focused') {
      return { category: MailCategory.Focused };
    }
    if (classification === 'other') {
      return { category: MailCategory.Other };
    }
    return {};
  }

  public toFetched(summary: MailMessageSummary, dto: GraphMessageDto): FetchedMessage {
    const content: string = (dto.body?.content ?? '').slice(0, maximumBody);
    const body: MailBody = {
      kind: dto.body?.contentType?.toLowerCase() === 'html' ? MailBodyKind.Html : MailBodyKind.Text,
      content,
    };
    return {
      summary: this.toSummary(summary.accountId, dto, summary.folderId) ?? summary,
      cc: this.addresses(dto.ccRecipients),
      replyTo: this.addresses(dto.replyTo),
      body,
      attachments: (dto.attachments ?? []).flatMap((attachment: GraphAttachmentDto): ReadonlyArray<MailAttachment> =>
        isMailAttachmentId(attachment.id)
          ? [
              {
                id: attachment.id,
                name: attachment.name ?? 'attachment',
                contentType: attachment.contentType ?? 'application/octet-stream',
                size: Math.max(0, Math.round(attachment.size ?? 0)),
                isInline: attachment.isInline ?? false,
              },
            ]
          : [],
      ),
      ...this.unsubscribeOf(dto),
    };
  }

  private unsubscribeOf(dto: GraphMessageDto): { readonly unsubscribe?: MailUnsubscribe } {
    const named: (name: string) => string = (name: string): string =>
      dto.internetMessageHeaders?.find(
        (header: { readonly name: string; readonly value: string }): boolean =>
          header.name.toLowerCase() === name.toLowerCase(),
      )?.value ?? '';
    const unsubscribe: MailUnsubscribe | undefined = parseListUnsubscribe(
      named('List-Unsubscribe'),
      named('List-Unsubscribe-Post'),
    );
    return unsubscribe === undefined ? {} : { unsubscribe };
  }

  private address(recipient: GraphRecipientDto | null | undefined): MailAddress {
    return { name: recipient?.emailAddress?.name ?? '', address: recipient?.emailAddress?.address ?? '' };
  }

  private addresses(recipients: ReadonlyArray<GraphRecipientDto> | null | undefined): ReadonlyArray<MailAddress> {
    return (recipients ?? []).map((recipient: GraphRecipientDto): MailAddress => this.address(recipient));
  }
}
