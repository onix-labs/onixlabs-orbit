import type { ImportTodosRequest } from '../../todos/import-todos-request';
import { importTodosRequestSchema } from '../../todos/import-todos-request-schema';
import type { ImportTodosResult } from '../../todos/import-todos-result';
import { importTodosResultSchema } from '../../todos/import-todos-result-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Reads to-dos from a file the user picks, into new lists.
 */
export const importTodosContract: InvokeContract<ImportTodosRequest, ImportTodosResult> = {
  channel: IpcChannel.TodosImport,
  request: importTodosRequestSchema,
  response: importTodosResultSchema,
};
