import type { DownloadState } from '@shared/downloads/download-state';

/**
 * A row of the `downloads` table as `DownloadStore` selects it, with its columns renamed to camel
 * case and its values as SQLite holds them.
 */
export interface StoredDownloadRow {
  readonly id: string;
  readonly url: string;
  /** JSON. */
  readonly urlChain: string;
  readonly pageUrl: string | null;
  readonly fileName: string;
  readonly savePath: string;
  readonly partialPath: string;
  readonly mimeType: string;
  readonly totalBytes: number;
  readonly receivedBytes: number;
  readonly state: DownloadState;
  readonly eTag: string;
  readonly lastModified: string;
  /** 0 or 1. */
  readonly isDangerous: number;
  readonly sessionLabel: string;
  readonly startedAt: number;
  readonly finishedAt: number | null;
}
