import type { Note } from '../../notes/note';
import { noteSchema } from '../../notes/note-schema';
import type { UpdateNoteRequest } from '../../notes/update-note-request';
import { updateNoteRequestSchema } from '../../notes/update-note-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Changes a note: autosaves while typing, and a checkpoint when the user saves or leaves it.
 */
export const updateNoteContract: InvokeContract<UpdateNoteRequest, Note> = {
  channel: IpcChannel.NotesUpdateNote,
  request: updateNoteRequestSchema,
  response: noteSchema,
};
