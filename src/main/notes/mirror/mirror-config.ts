/**
 * Where the plain-file copy goes, and how the last run went.
 */
export interface MirrorConfig {
  /** The "Orbit Notes" folder Orbit made inside the folder the user chose. */
  readonly folder: string;
  /** Where that folder really was when made, so a link swapped in for it is noticed. */
  readonly realPath: string;
  readonly lastSyncedAt: string | undefined;
  readonly lastError: string | undefined;
  readonly noteCount: number;
}
