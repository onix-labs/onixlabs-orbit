import * as z from 'zod';

import type { Note } from '../../notes/note';
import type { NoteRequest } from '../../notes/note-request';
import { noteRequestSchema } from '../../notes/note-request-schema';
import { noteSchema } from '../../notes/note-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Reads one note, or `undefined` when there is no such note.
 */
export const getNoteContract: InvokeContract<NoteRequest, Note | undefined> = {
  channel: IpcChannel.NotesGetNote,
  request: noteRequestSchema,
  response: z.union([noteSchema, z.undefined()]),
};
