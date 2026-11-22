import type { BackupOverview } from '../../backup/backup-overview';
import { backupOverviewSchema } from '../../backup/backup-overview-schema';
import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Asks the user for a backup folder with the system's folder picker, and answers with the
 * overview, changed or not. A window never names the folder itself.
 */
export const chooseBackupFolderContract: InvokeContract<EmptyRequest, BackupOverview> = {
  channel: IpcChannel.BackupChooseFolder,
  request: emptyRequestSchema,
  response: backupOverviewSchema,
};
