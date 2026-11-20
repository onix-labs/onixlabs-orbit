import type { DownloadEntry } from './download-entry';
import { DownloadState } from './download-state';

const activeStates: ReadonlySet<DownloadState> = new Set<DownloadState>([
  DownloadState.Progressing,
  DownloadState.Paused,
  DownloadState.AwaitingConfirmation,
]);

/**
 * Whether a download is still under way: receiving, paused, or waiting for the user to keep it.
 * @param entry The download.
 * @returns Returns `true` while it is.
 */
export function isActiveDownload(entry: DownloadEntry): boolean {
  return activeStates.has(entry.state);
}
