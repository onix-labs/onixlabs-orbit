import type { BackupOverview } from '../../backup/backup-overview';
import { backupOverviewSchema } from '../../backup/backup-overview-schema';
import type { BackupSettingsUpdate } from '../../backup/backup-settings-update';
import { backupSettingsUpdateSchema } from '../../backup/backup-settings-update-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Changes how often Orbit backs up and how many backups it keeps.
 */
export const updateBackupSettingsContract: InvokeContract<BackupSettingsUpdate, BackupOverview> = {
  channel: IpcChannel.BackupUpdateSettings,
  request: backupSettingsUpdateSchema,
  response: backupOverviewSchema,
};
