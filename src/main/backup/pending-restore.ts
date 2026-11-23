/**
 * A restore the user asked for, carried out at the next start before the database opens.
 */
export interface PendingRestore {
  /** The backup folder it was listed in. */
  readonly folder: string;
  /** Where that folder really was, when the user chose it. */
  readonly folderRealPath?: string | undefined;
  readonly name: string;
}
