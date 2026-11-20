/**
 * A window asked about a download that isn't in the list, usually because another window removed it.
 */
export class DownloadNotFoundError extends Error {
  public constructor(id: string) {
    super(`There is no download ${id}.`);
    this.name = 'DownloadNotFoundError';
  }
}
