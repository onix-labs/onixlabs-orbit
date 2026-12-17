/**
 * Where Orbit keeps the data a backup covers, and the files backing up uses beside it.
 */
export interface DataPaths {
  /** `orbit.sqlite`: every note, to-do, setting and cached message. */
  readonly databasePath: string;
  /** The pictures and files attached to notes and to-dos, named by their SHA-256. */
  readonly attachmentsFolder: string;
  /** Orbit's own backup folder, used until the user chooses another. */
  readonly defaultBackupFolder: string;
  /** Where a damaged database is moved to, never deleted. */
  readonly damagedFolder: string;
  /** `backup.json`. */
  readonly configPath: string;
  /** The restore asked for, carried out at the next start before the database opens. */
  readonly pendingRestorePath: string;
}
