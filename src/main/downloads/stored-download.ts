import type { DownloadState } from '@shared/downloads/download-state';

/**
 * A download as the history keeps it: enough to show it after a restart, and to carry it on from its
 * partial file if Orbit quit or crashed before it finished.
 */
export interface StoredDownload {
  readonly id: string;
  readonly url: string;
  readonly urlChain: ReadonlyArray<string>;
  readonly pageUrl: string | undefined;
  readonly fileName: string;
  readonly savePath: string;
  /** Where the unfinished data is. Electron writes straight to the save path, so they match today. */
  readonly partialPath: string;
  readonly mimeType: string;
  readonly totalBytes: number;
  readonly receivedBytes: number;
  readonly state: DownloadState;
  readonly eTag: string;
  readonly lastModified: string;
  readonly isDangerous: boolean;
  /** The label of the web session it came from, so it carries on with the same cookies. */
  readonly sessionLabel: string;
  readonly startedAt: number;
  readonly finishedAt: number | undefined;
}
