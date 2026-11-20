/**
 * The system couldn't open a downloaded file, usually because it was moved or deleted.
 */
export class DownloadOpenError extends Error {
  public constructor(reason: string) {
    super(`The file could not be opened: ${reason}`);
    this.name = 'DownloadOpenError';
  }
}
