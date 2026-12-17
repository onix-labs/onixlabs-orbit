import type { OpenNoteAttachmentResult } from '../../notes/open-note-attachment-result';
import { openNoteAttachmentResultSchema } from '../../notes/open-note-attachment-result-schema';
import type { OpenTodoAttachmentRequest } from '../../todos/open-todo-attachment-request';
import { openTodoAttachmentRequestSchema } from '../../todos/open-todo-attachment-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Opens a to-do's file in its default app, as a copy marked as downloaded, or answers the risk the
 * user must confirm first. Only a file attached to that to-do opens.
 */
export const openAttachmentTodosContract: InvokeContract<OpenTodoAttachmentRequest, OpenNoteAttachmentResult> = {
  channel: IpcChannel.TodosOpenAttachment,
  request: openTodoAttachmentRequestSchema,
  response: openNoteAttachmentResultSchema,
};
