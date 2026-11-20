import type { DownloadEntry } from './download-entry';
import { DownloadState } from './download-state';

/**
 * Whether "clear finished" removes a download: it completed, was cancelled, or failed in a way that
 * can't carry on. Interrupted downloads that can still resume are kept, so they aren't lost.
 * @param entry The download.
 * @returns Returns `true` when it is finished.
 */
export function isFinishedDownload(entry: DownloadEntry): boolean {
  switch (entry.state) {
    case DownloadState.Completed:
    case DownloadState.Cancelled:
      return true;
    case DownloadState.Interrupted:
      return !entry.canResume;
    case DownloadState.Progressing:
    case DownloadState.Paused:
    case DownloadState.AwaitingConfirmation:
      return false;
  }
}
