import type { CreateFromTemplateRequest } from '../../notes/create-from-template-request';
import { createFromTemplateRequestSchema } from '../../notes/create-from-template-request-schema';
import type { Note } from '../../notes/note';
import { noteSchema } from '../../notes/note-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Makes a new note from a template, with the date and time filled in.
 */
export const createFromTemplateContract: InvokeContract<CreateFromTemplateRequest, Note> = {
  channel: IpcChannel.NotesCreateFromTemplate,
  request: createFromTemplateRequestSchema,
  response: noteSchema,
};
