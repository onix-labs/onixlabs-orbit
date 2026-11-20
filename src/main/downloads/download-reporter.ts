import type { DownloadEntry } from '@shared/downloads/download-entry';
import type { DownloadList } from '@shared/downloads/download-list';

/**
 * Tells Orbit's windows what happened to downloads.
 */
export abstract class DownloadReporter {
  /** A download started or changed. */
  public abstract changed(entry: DownloadEntry): void;

  /** Downloads were removed from the list. */
  public abstract listChanged(list: DownloadList): void;

  /** A dangerous file is held; ask the user in the given window whether to keep it. */
  public abstract dangerDetected(entry: DownloadEntry, windowId: number): void;
}
