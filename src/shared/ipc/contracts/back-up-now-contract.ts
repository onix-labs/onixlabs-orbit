import type { BackupOverview } from '../../backup/backup-overview';
import { backupOverviewSchema } from '../../backup/backup-overview-schema';
import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Backs up now, and answers with the overview once done. A backup that fails says why in the
 * overview's status rather than failing the request.
 */
export const backUpNowContract: InvokeContract<EmptyRequest, BackupOverview> = {
  channel: IpcChannel.BackupBackUpNow,
  request: emptyRequestSchema,
  response: backupOverviewSchema,
};
