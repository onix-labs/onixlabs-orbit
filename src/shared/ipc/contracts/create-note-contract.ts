import type { CreateNoteRequest } from '../../notes/create-note-request';
import { createNoteRequestSchema } from '../../notes/create-note-request-schema';
import type { Note } from '../../notes/note';
import { noteSchema } from '../../notes/note-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Creates a note.
 */
export const createNoteContract: InvokeContract<CreateNoteRequest, Note> = {
  channel: IpcChannel.NotesCreateNote,
  request: createNoteRequestSchema,
  response: noteSchema,
};
