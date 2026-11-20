import type { Notebook } from '../../notes/notebook';
import { notebookSchema } from '../../notes/notebook-schema';
import type { RenameNotebookRequest } from '../../notes/rename-notebook-request';
import { renameNotebookRequestSchema } from '../../notes/rename-notebook-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Renames a notebook.
 */
export const renameNotebookContract: InvokeContract<RenameNotebookRequest, Notebook> = {
  channel: IpcChannel.NotesRenameNotebook,
  request: renameNotebookRequestSchema,
  response: notebookSchema,
};
