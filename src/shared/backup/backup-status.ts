import type { DatabaseHealth } from './database-health';

/**
 * How backing up has been going.
 */
export interface BackupStatus {
  readonly lastSucceededAt: string | undefined;
  readonly lastFailedAt: string | undefined;
  /** What went wrong last time, in plain words; `undefined` once a backup succeeds again. */
  readonly lastError: string | undefined;
  /** How many tries have failed since the last one that worked. */
  readonly failuresInARow: number;
  readonly isRunning: boolean;
  readonly databaseHealth: DatabaseHealth;
}
