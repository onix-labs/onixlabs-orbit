/**
 * What a download reported while it is still running.
 */
export enum DownloadUpdate {
  Progressing = 'progressing',
  /** Stopped by a failure; it may be able to resume. */
  Interrupted = 'interrupted',
}
