import type { BackupOverview } from '../../backup/backup-overview';
import { backupOverviewSchema } from '../../backup/backup-overview-schema';
import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Goes back to Orbit's own backup folder.
 */
export const useDefaultBackupFolderContract: InvokeContract<EmptyRequest, BackupOverview> = {
  channel: IpcChannel.BackupUseDefaultFolder,
  request: emptyRequestSchema,
  response: backupOverviewSchema,
};
