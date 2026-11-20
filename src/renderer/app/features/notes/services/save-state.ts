/**
 * Where the open note's changes are.
 */
export enum SaveState {
  Saved = 'saved',
  /** Typed but not yet sent: the autosave is waiting for a pause. */
  Pending = 'pending',
  Saving = 'saving',
  /** The last save failed; it is tried again shortly, and nothing typed is lost. */
  Failed = 'failed',
}
