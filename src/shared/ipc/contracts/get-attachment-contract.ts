import * as z from 'zod';

import type { Attachment } from '../../notes/attachment';
import type { AttachmentRequest } from '../../notes/attachment-request';
import { attachmentRequestSchema } from '../../notes/attachment-request-schema';
import { attachmentSchema } from '../../notes/attachment-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * An attachment's name, kind and size, for the chip that shows it in a note.
 */
export const getAttachmentContract: InvokeContract<AttachmentRequest, Attachment | undefined> = {
  channel: IpcChannel.NotesGetAttachment,
  request: attachmentRequestSchema,
  response: z.union([attachmentSchema, z.undefined()]),
};
