import type { BackupOverview } from '../../backup/backup-overview';
import { backupOverviewSchema } from '../../backup/backup-overview-schema';
import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Answers the backup settings, how backing up has been going, and the backups.
 */
export const getBackupOverviewContract: InvokeContract<EmptyRequest, BackupOverview> = {
  channel: IpcChannel.BackupGetOverview,
  request: emptyRequestSchema,
  response: backupOverviewSchema,
};
