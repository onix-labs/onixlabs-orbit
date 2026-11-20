import type { Note } from '../../notes/note';
import { noteSchema } from '../../notes/note-schema';
import type { SetNoteStateRequest } from '../../notes/set-note-state-request';
import { setNoteStateRequestSchema } from '../../notes/set-note-state-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Archives, trashes or restores a note.
 */
export const setNoteStateContract: InvokeContract<SetNoteStateRequest, Note> = {
  channel: IpcChannel.NotesSetNoteState,
  request: setNoteStateRequestSchema,
  response: noteSchema,
};
