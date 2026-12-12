import type { AddFileAttachmentRequest } from '../../notes/add-file-attachment-request';
import { addFileAttachmentRequestSchema } from '../../notes/add-file-attachment-request-schema';
import type { Attachment } from '../../notes/attachment';
import { attachmentSchema } from '../../notes/attachment-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Keeps any file with the notes, such as one dropped on the editor, from the bytes the window read.
 */
export const addFileAttachmentContract: InvokeContract<AddFileAttachmentRequest, Attachment> = {
  channel: IpcChannel.NotesAddFileAttachment,
  request: addFileAttachmentRequestSchema,
  response: attachmentSchema,
};
