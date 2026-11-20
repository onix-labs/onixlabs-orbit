/**
 * Where a download stands.
 */
export enum DownloadState {
  /** Receiving data. */
  Progressing = 'progressing',
  /** Stopped by the user, and can carry on. */
  Paused = 'paused',
  /** A file that could harm the computer, held until the user keeps or discards it. */
  AwaitingConfirmation = 'awaiting-confirmation',
  Completed = 'completed',
  Cancelled = 'cancelled',
  /** Stopped by a network or disk failure, or by Orbit quitting. May carry on, or be retried. */
  Interrupted = 'interrupted',
}
