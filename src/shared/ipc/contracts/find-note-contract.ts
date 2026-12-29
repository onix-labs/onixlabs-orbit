import * as z from 'zod';

import type { FindNoteRequest } from '../../notes/find-note-request';
import { findNoteRequestSchema } from '../../notes/find-note-request-schema';
import type { Note } from '../../notes/note';
import { noteSchema } from '../../notes/note-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Finds the note a `[[link]]` names, by title.
 */
export const findNoteContract: InvokeContract<FindNoteRequest, Note | undefined> = {
  channel: IpcChannel.NotesFindNote,
  request: findNoteRequestSchema,
  response: z.union([noteSchema, z.undefined()]),
};
