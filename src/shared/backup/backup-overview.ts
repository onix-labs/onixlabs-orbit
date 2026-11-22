import type { BackupEntry } from './backup-entry';
import type { BackupSettings } from './backup-settings';
import type { BackupStatus } from './backup-status';

/**
 * Everything Settings › Backup shows: the settings, how backing up has been going, and the
 * backups, newest first.
 */
export interface BackupOverview {
  readonly settings: BackupSettings;
  readonly status: BackupStatus;
  readonly backups: ReadonlyArray<BackupEntry>;
}
