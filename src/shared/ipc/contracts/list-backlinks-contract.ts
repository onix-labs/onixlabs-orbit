import * as z from 'zod';

import type { NoteRequest } from '../../notes/note-request';
import { noteRequestSchema } from '../../notes/note-request-schema';
import type { NoteSummary } from '../../notes/note-summary';
import { noteSummarySchema } from '../../notes/note-summary-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Lists the notes that link to a note with `[[its title]]`.
 */
export const listBacklinksContract: InvokeContract<NoteRequest, ReadonlyArray<NoteSummary>> = {
  channel: IpcChannel.NotesListBacklinks,
  request: noteRequestSchema,
  response: z.array(noteSummarySchema),
};
