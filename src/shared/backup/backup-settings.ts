import type { BackupFrequency } from './backup-frequency';

/**
 * Where and how often Orbit backs up its database. Kept in a small file beside the database rather
 * than in it, so Orbit can still find its backups when the database itself is damaged.
 */
export interface BackupSettings {
  /** The folder backups go in. */
  readonly folder: string;
  /** Whether that is Orbit's own folder on this computer's disk, rather than one the user chose. */
  readonly isDefaultFolder: boolean;
  readonly frequency: BackupFrequency;
  /** How many backups to keep; the oldest go first. */
  readonly keep: number;
}
