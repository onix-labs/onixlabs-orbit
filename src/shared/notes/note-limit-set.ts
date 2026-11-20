/**
 * The limits on notes (see `noteLimits`).
 */
export interface NoteLimitSet {
  readonly titleLength: number;
  readonly bodyLength: number;
  readonly tagLength: number;
  readonly tagCount: number;
  readonly notebookNameLength: number;
  readonly queryLength: number;
  /** An attachment's bytes, after decoding. */
  readonly attachmentBytes: number;
  /** How many revisions are kept for each note. */
  readonly revisionsKept: number;
  /** How long a trashed note is kept, in days. */
  readonly trashDays: number;
}
