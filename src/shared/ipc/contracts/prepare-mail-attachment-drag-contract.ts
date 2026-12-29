import * as z from 'zod';

import type { AttachmentRequest } from '../../mail/attachment-request';
import { attachmentRequestSchema } from '../../mail/attachment-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Fetches an attachment the user has pressed on, so it is ready if they drag it out.
 */
export const prepareMailAttachmentDragContract: InvokeContract<AttachmentRequest, boolean> = {
  channel: IpcChannel.MailPrepareAttachmentDrag,
  request: attachmentRequestSchema,
  response: z.boolean(),
};
