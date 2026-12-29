import * as z from 'zod';

import type { AttachmentRequest } from '../../notes/attachment-request';
import { attachmentRequestSchema } from '../../notes/attachment-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Shows a note's PDF in a window of its own; answers `false` for anything that is not really a PDF.
 */
export const previewNoteAttachmentContract: InvokeContract<AttachmentRequest, boolean> = {
  channel: IpcChannel.NotesPreviewAttachment,
  request: attachmentRequestSchema,
  response: z.boolean(),
};
