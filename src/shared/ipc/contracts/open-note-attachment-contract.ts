import type { OpenNoteAttachmentRequest } from '../../notes/open-note-attachment-request';
import { openNoteAttachmentRequestSchema } from '../../notes/open-note-attachment-request-schema';
import type { OpenNoteAttachmentResult } from '../../notes/open-note-attachment-result';
import { openNoteAttachmentResultSchema } from '../../notes/open-note-attachment-result-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Opens a note's attachment in its default app, or answers the risk the user must confirm first.
 */
export const openNoteAttachmentContract: InvokeContract<OpenNoteAttachmentRequest, OpenNoteAttachmentResult> = {
  channel: IpcChannel.NotesOpenAttachment,
  request: openNoteAttachmentRequestSchema,
  response: openNoteAttachmentResultSchema,
};
