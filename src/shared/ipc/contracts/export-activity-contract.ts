import { booleanResultSchema } from '../../ai/boolean-result-schema';
import type { ExportActivityRequest } from '../../ai/export-activity-request';
import { exportActivityRequestSchema } from '../../ai/export-activity-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Exports the activity log to a file the user picks; answers whether it was saved.
 */
export const exportActivityContract: InvokeContract<ExportActivityRequest, boolean> = {
  channel: IpcChannel.AiExportActivity,
  request: exportActivityRequestSchema,
  response: booleanResultSchema,
};
