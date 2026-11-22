import type { BackupReason } from './backup-reason';

/**
 * One backup in the backup folder.
 */
export interface BackupEntry {
  /** Its file name, which is also how a window names it to restore it. */
  readonly name: string;
  readonly createdAt: string;
  readonly reason: BackupReason;
  /** The database file's size in bytes, without the note pictures kept beside it. */
  readonly size: number;
}
