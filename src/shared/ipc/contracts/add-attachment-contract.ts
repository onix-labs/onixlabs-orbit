import type { AddAttachmentRequest } from '../../notes/add-attachment-request';
import { addAttachmentRequestSchema } from '../../notes/add-attachment-request-schema';
import type { Attachment } from '../../notes/attachment';
import { attachmentSchema } from '../../notes/attachment-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Keeps an image with the notes, such as one pasted into the editor.
 */
export const addAttachmentContract: InvokeContract<AddAttachmentRequest, Attachment> = {
  channel: IpcChannel.NotesAddAttachment,
  request: addAttachmentRequestSchema,
  response: attachmentSchema,
};
