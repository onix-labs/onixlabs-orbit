import { MailCategory } from '@shared/mail/mail-category';
import type { MailUnsubscribe } from '@shared/mail/mail-unsubscribe';
import { parseListUnsubscribe } from '@shared/mail/parse-list-unsubscribe';
import type { AccountId } from '@shared/accounts/account-id';
import { htmlToText } from '@shared/mail/html-to-text';
import { isMailAttachmentId } from '@shared/mail/is-mail-attachment-id';
import { isMailMessageId } from '@shared/mail/is-mail-message-id';
import { isMailThreadId } from '@shared/mail/is-mail-thread-id';
import type { MailAddress } from '@shared/mail/mail-address';
import type { MailAttachment } from '@shared/mail/mail-attachment';
import type { MailBody } from '@shared/mail/mail-body';
import { MailBodyKind } from '@shared/mail/mail-body-kind';
import type { MailFolderId } from '@shared/mail/mail-folder-id';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import { parseAddressList } from '@shared/mail/parse-address-list';

import type { FetchedMessage } from '../providers/fetched-message';
import type { GmailHeaderDto } from './dto/gmail-header-dto';
import type { GmailMessageDto } from './dto/gmail-message-dto';
import type { GmailPartDto } from './dto/gmail-part-dto';

const maximumBody: number = 8 * 1024 * 1024;

function header(part: GmailPartDto | undefined, name: string): string {
  const found: GmailHeaderDto | undefined = part?.headers?.find(
    (candidate: GmailHeaderDto): boolean => candidate.name.toLowerCase() === name.toLowerCase(),
  );
  return found?.value ?? '';
}

function decode(data: string, contentType: string): string {
  const bytes: Buffer = Buffer.from(data, 'base64url');
  const charset: string = /charset="?([^";\s]+)"?/i.exec(contentType)?.[1] ?? 'utf-8';
  try {
    return new TextDecoder(charset).decode(bytes);
  } catch {
    return new TextDecoder('utf-8').decode(bytes);
  }
}

function walk(part: GmailPartDto, visit: (part: GmailPartDto) => void): void {
  visit(part);
  for (const child of part.parts ?? []) {
    walk(child, visit);
  }
}

/** Gmail's category labels, and the inbox tabs they are. */
const categoryLabels: ReadonlyArray<readonly [string, MailCategory]> = [
  ['CATEGORY_PERSONAL', MailCategory.Primary],
  ['CATEGORY_SOCIAL', MailCategory.Social],
  ['CATEGORY_PROMOTIONS', MailCategory.Promotions],
  ['CATEGORY_UPDATES', MailCategory.Updates],
  ['CATEGORY_FORUMS', MailCategory.Forums],
];

// The inbox tab Gmail sorted a message into, where the account has the tabs.
function categoryOf(labels: ReadonlyArray<string>): { readonly category?: MailCategory } {
  const found: readonly [string, MailCategory] | undefined = categoryLabels.find(
    ([label]: readonly [string, MailCategory]): boolean => labels.includes(label),
  );
  return found === undefined ? {} : { category: found[1] };
}

/**
 * Turns Gmail's messages into Orbit's.
 */
export class GmailMessageMapper {
  /**
   * The value of one header of a message.
   * @param dto The message.
   * @param name The header's name.
   * @returns Returns its value, or `''`.
   */
  public header(dto: GmailMessageDto, name: string): string {
    return header(dto.payload, name);
  }

  public toSummary(accountId: AccountId, dto: GmailMessageDto, folderId: MailFolderId): MailMessageSummary | undefined {
    const threadId: string = dto.threadId ?? dto.id;
    const time: number = Number(dto.internalDate ?? Number.NaN);
    if (!isMailMessageId(dto.id) || !isMailThreadId(threadId) || !Number.isFinite(time)) {
      return undefined;
    }
    const labels: ReadonlyArray<string> = dto.labelIds ?? [];
    const from: MailAddress = parseAddressList(header(dto.payload, 'From'))[0] ?? { name: '', address: '' };
    return {
      accountId,
      id: dto.id,
      folderId,
      threadId,
      from,
      to: parseAddressList(header(dto.payload, 'To')),
      subject: header(dto.payload, 'Subject'),
      preview: htmlToText(dto.snippet ?? '').slice(0, 1000),
      receivedAt: new Date(time).toISOString(),
      isRead: !labels.includes('UNREAD'),
      isFlagged: labels.includes('STARRED'),
      hasAttachments: dto.payload?.mimeType === 'multipart/mixed',
      ...categoryOf(labels),
    };
  }

  public toFetched(summary: MailMessageSummary, dto: GmailMessageDto): FetchedMessage {
    let html: string | undefined;
    let text: string | undefined;
    const attachments: Array<MailAttachment> = [];
    if (dto.payload !== undefined) {
      walk(dto.payload, (part: GmailPartDto): void => {
        const type: string = header(part, 'Content-Type') || (part.mimeType ?? '');
        const attachmentId: string | undefined = part.body?.attachmentId;
        // A picture shown in place may come without a file name, named only by its Content-ID.
        const contentId: string = header(part, 'Content-ID').trim().replace(/^<|>$/g, '');
        const isFile: boolean = (part.filename ?? '') !== '' || contentId !== '';
        if (isFile && attachmentId !== undefined && isMailAttachmentId(attachmentId)) {
          attachments.push({
            id: attachmentId,
            name: part.filename === undefined || part.filename === '' ? 'picture' : part.filename,
            contentType: part.mimeType ?? 'application/octet-stream',
            size: Math.max(0, part.body?.size ?? 0),
            isInline: /^inline/i.test(header(part, 'Content-Disposition')) || contentId !== '',
            ...(contentId === '' ? {} : { contentId: contentId.slice(0, 256) }),
          });
          return;
        }
        const data: string | undefined = part.body?.data;
        if (data === undefined) {
          return;
        }
        if (part.mimeType === 'text/html' && html === undefined) {
          html = decode(data, type);
        } else if (part.mimeType === 'text/plain' && text === undefined) {
          text = decode(data, type);
        }
      });
    }
    const body: MailBody =
      html !== undefined
        ? { kind: MailBodyKind.Html, content: html.slice(0, maximumBody) }
        : { kind: MailBodyKind.Text, content: (text ?? '').slice(0, maximumBody) };
    return {
      summary: {
        ...summary,
        hasAttachments: attachments.some((attachment: MailAttachment): boolean => !attachment.isInline),
      },
      cc: parseAddressList(header(dto.payload, 'Cc')),
      replyTo: parseAddressList(header(dto.payload, 'Reply-To')),
      body,
      attachments,
      ...this.unsubscribeOf(dto.payload),
    };
  }

  private unsubscribeOf(payload: GmailPartDto | undefined): { readonly unsubscribe?: MailUnsubscribe } {
    const unsubscribe: MailUnsubscribe | undefined = parseListUnsubscribe(
      header(payload, 'List-Unsubscribe'),
      header(payload, 'List-Unsubscribe-Post'),
    );
    return unsubscribe === undefined ? {} : { unsubscribe };
  }
}
