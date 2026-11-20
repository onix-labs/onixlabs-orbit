/**
 * A command that doesn't fit the download as it stands, such as opening one that was cancelled, or
 * carrying one on when the session it came from is gone.
 */
export class DownloadCommandError extends Error {
  public constructor(message: string) {
    super(message);
    this.name = 'DownloadCommandError';
  }
}
