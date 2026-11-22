import type { BackupFrequency } from './backup-frequency';

/**
 * A change to the backup settings from a window. The folder is never named by a window: it changes
 * only through the system's folder picker, which the main process opens.
 */
export interface BackupSettingsUpdate {
  readonly frequency?: BackupFrequency | undefined;
  readonly keep?: number | undefined;
}
