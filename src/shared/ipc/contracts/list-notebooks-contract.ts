import * as z from 'zod';

import type { Notebook } from '../../notes/notebook';
import { notebookSchema } from '../../notes/notebook-schema';
import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Lists every notebook and section.
 */
export const listNotebooksContract: InvokeContract<EmptyRequest, ReadonlyArray<Notebook>> = {
  channel: IpcChannel.NotesListNotebooks,
  request: emptyRequestSchema,
  response: z.array(notebookSchema),
};
