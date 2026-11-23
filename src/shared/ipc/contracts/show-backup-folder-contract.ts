import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyResponse } from '../empty-response';
import { emptyResponseSchema } from '../empty-response-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Shows the backup folder in the Finder (or the system's file manager).
 */
export const showBackupFolderContract: InvokeContract<EmptyRequest, EmptyResponse> = {
  channel: IpcChannel.BackupShowFolder,
  request: emptyRequestSchema,
  response: emptyResponseSchema,
};
