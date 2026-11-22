/**
 * The plain-file copy of the notes: a folder of Markdown files with their pictures, kept in step
 * with the notes one way (Orbit writes it and never reads it back).
 */
export interface NotesMirrorStatus {
  /** The folder Orbit writes, or `undefined` while the copy is off. */
  readonly folder: string | undefined;
  readonly lastSyncedAt: string | undefined;
  /** What went wrong last time, in plain words. */
  readonly lastError: string | undefined;
  /** How many notes the folder holds after the last run. */
  readonly notes: number;
}
