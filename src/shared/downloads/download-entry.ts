import type { DownloadState } from './download-state';

/**
 * One download in the list, as a window sees it.
 */
export interface DownloadEntry {
  readonly id: string;
  /** The address the file came from, after redirects. */
  readonly url: string;
  /** The page that started the download, when there was one. */
  readonly pageUrl: string | undefined;
  readonly fileName: string;
  /** Where the file is, or will be, on disk. Empty until the user has picked a place. */
  readonly savePath: string;
  readonly mimeType: string;
  /** The size of the file, or 0 when the server didn't say. */
  readonly totalBytes: number;
  readonly receivedBytes: number;
  readonly bytesPerSecond: number;
  /** How long until it finishes, when that can be worked out. */
  readonly secondsLeft: number | undefined;
  readonly state: DownloadState;
  /** Whether it can carry on from where it stopped, rather than start again. */
  readonly canResume: boolean;
  /** An executable, script or disk image from the internet. */
  readonly isDangerous: boolean;
  /** From a private window: never written to the download history. */
  readonly isPrivate: boolean;
  /** When it started, in milliseconds since the epoch. */
  readonly startedAt: number;
  readonly finishedAt: number | undefined;
}
