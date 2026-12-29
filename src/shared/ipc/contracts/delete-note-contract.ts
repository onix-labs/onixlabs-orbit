import * as z from 'zod';

import type { NoteRequest } from '../../notes/note-request';
import { noteRequestSchema } from '../../notes/note-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Deletes a trashed note for good. Answers `false` when the note is not in the trash.
 */
export const deleteNoteContract: InvokeContract<NoteRequest, boolean> = {
  channel: IpcChannel.NotesDeleteNote,
  request: noteRequestSchema,
  response: z.boolean(),
};
