import type { CreateNotebookRequest } from '../../notes/create-notebook-request';
import { createNotebookRequestSchema } from '../../notes/create-notebook-request-schema';
import type { Notebook } from '../../notes/notebook';
import { notebookSchema } from '../../notes/notebook-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Creates a notebook, or a section inside one.
 */
export const createNotebookContract: InvokeContract<CreateNotebookRequest, Notebook> = {
  channel: IpcChannel.NotesCreateNotebook,
  request: createNotebookRequestSchema,
  response: notebookSchema,
};
