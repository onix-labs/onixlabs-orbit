import * as z from 'zod';

import type { NoteRequest } from '../../notes/note-request';
import { noteRequestSchema } from '../../notes/note-request-schema';
import type { NoteRevision } from '../../notes/note-revision';
import { noteRevisionSchema } from '../../notes/note-revision-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Lists a note's earlier versions, newest first.
 */
export const listRevisionsContract: InvokeContract<NoteRequest, ReadonlyArray<NoteRevision>> = {
  channel: IpcChannel.NotesListRevisions,
  request: noteRequestSchema,
  response: z.array(noteRevisionSchema),
};
