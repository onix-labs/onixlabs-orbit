import type { ExportTodosRequest } from '../../todos/export-todos-request';
import { exportTodosRequestSchema } from '../../todos/export-todos-request-schema';
import type { ExportTodosResult } from '../../todos/export-todos-result';
import { exportTodosResultSchema } from '../../todos/export-todos-result-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Saves to-dos to a file the user picks.
 */
export const exportTodosContract: InvokeContract<ExportTodosRequest, ExportTodosResult> = {
  channel: IpcChannel.TodosExport,
  request: exportTodosRequestSchema,
  response: exportTodosResultSchema,
};
