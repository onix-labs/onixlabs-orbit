import type { AttachmentPreview } from '../../mail/attachment-preview';
import { attachmentPreviewSchema } from '../../mail/attachment-preview-schema';
import type { AttachmentRequest } from '../../mail/attachment-request';
import { attachmentRequestSchema } from '../../mail/attachment-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * An attachment to preview: a picture or text to show, or a PDF opened in a window of its own.
 */
export const previewMailAttachmentContract: InvokeContract<AttachmentRequest, AttachmentPreview> = {
  channel: IpcChannel.MailPreviewAttachment,
  request: attachmentRequestSchema,
  response: attachmentPreviewSchema,
};
