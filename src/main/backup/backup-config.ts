import type { BackupFrequency } from '@shared/backup/backup-frequency';

/**
 * What `backup.json` beside the database holds: the settings, and how backing up has gone.
 */
export interface BackupConfig {
  /** The folder the user chose, or `undefined` for Orbit's own. */
  readonly folder: string | undefined;
  /** Where that folder really was when chosen, so a link swapped in later is noticed. */
  readonly folderRealPath: string | undefined;
  readonly frequency: BackupFrequency;
  readonly keep: number;
  readonly lastSucceededAt: string | undefined;
  readonly lastFailedAt: string | undefined;
  readonly lastError: string | undefined;
  readonly failuresInARow: number;
}
