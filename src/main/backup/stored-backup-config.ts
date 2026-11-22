import type { BackupConfig } from './backup-config';

/**
 * `backup.json` as read, before defaults fill what is missing.
 */
export type StoredBackupConfig = {
  readonly [Key in keyof BackupConfig]?: BackupConfig[Key] | undefined;
};
