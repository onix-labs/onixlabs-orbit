import type { BackupOverview } from '../../backup/backup-overview';
import { backupOverviewSchema } from '../../backup/backup-overview-schema';
import type { EventContract } from '../event-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Tells every window that the backups, their settings or their status changed.
 */
export const backupChangedContract: EventContract<BackupOverview> = {
  channel: IpcChannel.BackupChanged,
  payload: backupOverviewSchema,
};
