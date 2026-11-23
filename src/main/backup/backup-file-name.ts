import type { BackupReason } from '@shared/backup/backup-reason';

/**
 * The name a backup made at `createdAt` for `reason` is given; see `backupNamePattern`.
 * @param createdAt When it was made.
 * @param reason Why.
 * @returns Returns the file name.
 */
export function backupFileName(createdAt: Date, reason: BackupReason): string {
  const stamp: string = createdAt.toISOString().replace(/[:.]/g, '-');
  return `orbit-backup-${stamp}-${reason}.sqlite`;
}
