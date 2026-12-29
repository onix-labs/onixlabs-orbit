import * as z from 'zod';

import type { NotebookRequest } from '../../notes/notebook-request';
import { notebookRequestSchema } from '../../notes/notebook-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Deletes a notebook and its sections, moving their notes to the trash. Answers how many notes moved.
 */
export const deleteNotebookContract: InvokeContract<NotebookRequest, number> = {
  channel: IpcChannel.NotesDeleteNotebook,
  request: notebookRequestSchema,
  response: z.number().int().nonnegative(),
};
