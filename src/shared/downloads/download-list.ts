import type { DownloadEntry } from './download-entry';

/**
 * The downloads, newest first.
 */
export interface DownloadList {
  readonly entries: ReadonlyArray<DownloadEntry>;
}
