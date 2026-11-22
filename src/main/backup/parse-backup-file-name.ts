import { backupNamePattern } from '@shared/backup/backup-name-pattern';
import { BackupReason } from '@shared/backup/backup-reason';

import type { ParsedBackupName } from './parsed-backup-name';

const reasons: ReadonlyMap<string, BackupReason> = new Map<string, BackupReason>(
  Object.values(BackupReason).map((reason: BackupReason): [string, BackupReason] => [reason, reason]),
);

/**
 * Reads a backup's file name.
 * @param name The file name.
 * @returns Returns when it was made and why, or `undefined` when it isn't a name Orbit gives its
 * backups (so the file is never listed, restored from or deleted).
 */
export function parseBackupFileName(name: string): ParsedBackupName | undefined {
  const match: RegExpExecArray | null = backupNamePattern.exec(name);
  if (match === null) {
    return undefined;
  }
  const [, day, hours, minutes, seconds, milliseconds, reasonText] = match;
  const reason: BackupReason | undefined = reasons.get(reasonText ?? '');
  const time: number = Date.parse(
    `${day ?? ''}T${hours ?? ''}:${minutes ?? ''}:${seconds ?? ''}.${milliseconds ?? ''}Z`,
  );
  if (reason === undefined || Number.isNaN(time)) {
    return undefined;
  }
  return { createdAt: new Date(time).toISOString(), reason };
}
