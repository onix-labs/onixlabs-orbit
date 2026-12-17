import type { AttachmentRequest } from '../../notes/attachment-request';
import { attachmentRequestSchema } from '../../notes/attachment-request-schema';
import type { NotePdf } from '../../notes/note-pdf';
import { notePdfSchema } from '../../notes/note-pdf-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Reads a note's PDF so the note can draw its pages in place, or says why it can't.
 */
export const readNotePdfContract: InvokeContract<AttachmentRequest, NotePdf> = {
  channel: IpcChannel.NotesReadPdf,
  request: attachmentRequestSchema,
  response: notePdfSchema,
};
