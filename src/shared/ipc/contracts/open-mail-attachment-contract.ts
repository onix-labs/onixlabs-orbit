import type { OpenAttachmentResult } from '../../mail/open-attachment-result';
import { openAttachmentResultSchema } from '../../mail/open-attachment-result-schema';
import type { OpenAttachmentRequest } from '../../mail/open-attachment-request';
import { openAttachmentRequestSchema } from '../../mail/open-attachment-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Saves an attachment to Downloads and opens it in its default app, a risky one only once confirmed.
 */
export const openMailAttachmentContract: InvokeContract<OpenAttachmentRequest, OpenAttachmentResult> = {
  channel: IpcChannel.MailOpenAttachment,
  request: openAttachmentRequestSchema,
  response: openAttachmentResultSchema,
};
