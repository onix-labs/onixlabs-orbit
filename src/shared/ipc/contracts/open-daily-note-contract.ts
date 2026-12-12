import type { Note } from '../../notes/note';
import { noteSchema } from '../../notes/note-schema';
import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Answers today's daily note, making it from its template first if there is none yet.
 */
export const openDailyNoteContract: InvokeContract<EmptyRequest, Note> = {
  channel: IpcChannel.NotesOpenDailyNote,
  request: emptyRequestSchema,
  response: noteSchema,
};
