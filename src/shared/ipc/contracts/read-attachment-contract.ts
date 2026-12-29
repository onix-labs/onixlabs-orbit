import * as z from 'zod';

import type { AttachmentData } from '../../notes/attachment-data';
import { attachmentDataSchema } from '../../notes/attachment-data-schema';
import type { AttachmentRequest } from '../../notes/attachment-request';
import { attachmentRequestSchema } from '../../notes/attachment-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Reads an attachment as a `data:` address for the editor's preview.
 */
export const readAttachmentContract: InvokeContract<AttachmentRequest, AttachmentData | undefined> = {
  channel: IpcChannel.NotesReadAttachment,
  request: attachmentRequestSchema,
  response: z.union([attachmentDataSchema, z.undefined()]),
};
