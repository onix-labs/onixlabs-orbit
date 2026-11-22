/**
 * Why a backup was made.
 */
export enum BackupReason {
  /** On the schedule chosen in Settings › Backup. */
  Scheduled = 'scheduled',
  /** The user pressed "Back up now". */
  Manual = 'manual',
  /** Just before Orbit changed the database's layout, after an update. */
  BeforeUpgrade = 'before-upgrade',
  /** The data as it was just before a restore, so the restore can be undone. */
  BeforeRestore = 'before-restore',
}
