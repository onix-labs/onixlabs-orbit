import type { BackupReason } from '@shared/backup/backup-reason';

/**
 * What a backup's file name says about it.
 */
export interface ParsedBackupName {
  readonly createdAt: string;
  readonly reason: BackupReason;
}
