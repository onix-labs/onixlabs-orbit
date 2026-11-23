import type { BackupOverview } from '../backup/backup-overview';
import type { BackupOverviewListener } from '../backup/backup-overview-listener';
import type { BackupSettingsUpdate } from '../backup/backup-settings-update';
import type { RestoreBackupRequest } from '../backup/restore-backup-request';
import type { Unsubscribe } from './unsubscribe';

/**
 * Backups of Orbit's database (every note, to-do and setting): where, how often, and restoring.
 */
export interface BackupApi {
  getOverview(): Promise<BackupOverview>;
  updateSettings(update: BackupSettingsUpdate): Promise<BackupOverview>;
  chooseFolder(): Promise<BackupOverview>;
  useDefaultFolder(): Promise<BackupOverview>;
  backUpNow(): Promise<BackupOverview>;
  /** Restarts Orbit to restore; answers `false` when the backup can't be used. */
  restore(request: RestoreBackupRequest): Promise<boolean>;
  showFolder(): Promise<void>;
  onChanged(listener: BackupOverviewListener): Unsubscribe;
}
