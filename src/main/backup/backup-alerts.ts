/**
 * Tells the user, outside Settings, that backups keep failing.
 */
export abstract class BackupAlerts {
  public abstract failing(message: string): void;
}
