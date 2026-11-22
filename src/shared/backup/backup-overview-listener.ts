import type { BackupOverview } from './backup-overview';

/**
 * Receives the backup overview each time it changes.
 */
export type BackupOverviewListener = (overview: BackupOverview) => void;
