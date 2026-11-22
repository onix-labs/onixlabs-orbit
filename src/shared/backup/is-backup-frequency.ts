import { BackupFrequency } from './backup-frequency';

const frequencies: ReadonlySet<string> = new Set<string>(Object.values(BackupFrequency));

/**
 * Checks that a value names how often to back up.
 * @param value The value.
 * @returns Returns `true` when it does.
 */
export function isBackupFrequency(value: string): value is BackupFrequency {
  return frequencies.has(value);
}
