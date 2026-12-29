import * as z from 'zod';

import type { ListNotesRequest } from '../../notes/list-notes-request';
import { listNotesRequestSchema } from '../../notes/list-notes-request-schema';
import type { NoteSummary } from '../../notes/note-summary';
import { noteSummarySchema } from '../../notes/note-summary-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Lists notes: everyday, pinned, archived or trashed, in a notebook or with a tag, or matching a search.
 */
export const listNotesContract: InvokeContract<ListNotesRequest, ReadonlyArray<NoteSummary>> = {
  channel: IpcChannel.NotesListNotes,
  request: listNotesRequestSchema,
  response: z.array(noteSummarySchema),
};
