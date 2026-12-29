import * as z from 'zod';

import type { AttachmentRequest } from '../../mail/attachment-request';
import { attachmentRequestSchema } from '../../mail/attachment-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Starts dragging an attachment out of the window, to Finder or another app, as a file.
 */
export const dragMailAttachmentContract: InvokeContract<AttachmentRequest, boolean> = {
  channel: IpcChannel.MailDragAttachment,
  request: attachmentRequestSchema,
  response: z.boolean(),
};
