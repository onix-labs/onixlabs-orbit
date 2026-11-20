/**
 * How a download ended. Once ended, the same download item can't carry on.
 */
export enum DownloadOutcome {
  Completed = 'completed',
  Cancelled = 'cancelled',
  Interrupted = 'interrupted',
}
