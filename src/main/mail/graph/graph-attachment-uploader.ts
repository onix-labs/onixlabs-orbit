import type { MailMessageId } from '@shared/mail/mail-message-id';

import type { HttpClient } from '../../net/http-client';
import { HttpMethod } from '../../net/http-method';
import type { HttpResponse } from '../../net/http-response';
import { UnexpectedResponseError } from '../../net/unexpected-response-error';
import type { OutgoingAttachment } from '../compose/outgoing-attachment';
import type { GraphUploadSessionDto } from './dto/graph-upload-session-dto';
import { graphUploadSessionSchema } from './dto/graph-upload-session-schema';
import type { GraphClient } from './graph-client';
import { isGraphUploadUrl } from './is-graph-upload-url';

/** Graph takes a file in the request itself below 3 MB; larger ones go through an upload session. */
const largestInlineBytes: number = 3 * 1024 * 1024;
/** Each piece of an upload is a multiple of 320 KiB, as Graph asks; ten of them is 3.125 MiB. */
const pieceBytes: number = 10 * 320 * 1024;

/**
 * Adds files to an Outlook draft: small ones in one request, large ones in pieces through an
 * upload session. The session's address carries its own permission, so the account's token never
 * goes to it, and the address is checked to be Microsoft's before any of the file does.
 */
export class GraphAttachmentUploader {
  public constructor(
    private readonly graph: GraphClient,
    private readonly http: HttpClient,
  ) {}

  public async addAll(draftId: MailMessageId, attachments: ReadonlyArray<OutgoingAttachment>): Promise<void> {
    for (const attachment of attachments) {
      if (attachment.bytes.byteLength < largestInlineBytes) {
        await this.graph.postWithoutAnswer(`/me/messages/${encodeURIComponent(draftId)}/attachments`, {
          '@odata.type': '#microsoft.graph.fileAttachment',
          name: attachment.name,
          contentType: attachment.contentType,
          contentBytes: Buffer.from(attachment.bytes).toString('base64'),
          ...(attachment.contentId === undefined ? {} : { isInline: true, contentId: attachment.contentId }),
        });
      } else {
        await this.upload(draftId, attachment);
      }
    }
  }

  private async upload(draftId: MailMessageId, attachment: OutgoingAttachment): Promise<void> {
    const size: number = attachment.bytes.byteLength;
    const session: GraphUploadSessionDto = await this.graph.post(
      `/me/messages/${encodeURIComponent(draftId)}/attachments/createUploadSession`,
      {
        AttachmentItem: {
          attachmentType: 'file',
          name: attachment.name,
          size,
          contentType: attachment.contentType,
          ...(attachment.contentId === undefined ? {} : { isInline: true, contentId: attachment.contentId }),
        },
      },
      graphUploadSessionSchema,
    );
    if (!isGraphUploadUrl(session.uploadUrl)) {
      throw new UnexpectedResponseError('Microsoft Graph sent an upload address somewhere else.', 0);
    }
    for (let start: number = 0; start < size; start += pieceBytes) {
      const end: number = Math.min(size, start + pieceBytes);
      const response: HttpResponse = await this.http.send({
        method: HttpMethod.Put,
        url: session.uploadUrl,
        headers: {
          'content-type': 'application/octet-stream',
          'content-range': `bytes ${String(start)}-${String(end - 1)}/${String(size)}`,
        },
        binaryBody: attachment.bytes.subarray(start, end),
      });
      if (response.status >= 400) {
        throw new UnexpectedResponseError(`Microsoft answered ${String(response.status)}.`, response.status);
      }
    }
  }
}
