import type { DownloadEntry } from './download-entry';
import { DownloadState } from './download-state';
import { formatBytes } from './format-bytes';
import { formatTimeLeft } from './format-time-left';

/**
 * The status line under a download's name: "12 MB of 40 MB · 2.1 MB/s · 15 seconds left",
 * "Paused · 12 MB of 40 MB", "40 MB", "Cancelled".
 * @param entry The download.
 * @returns Returns the status for people to read.
 */
export function describeDownload(entry: DownloadEntry): string {
  const amount: string =
    entry.totalBytes > 0
      ? `${formatBytes(entry.receivedBytes)} of ${formatBytes(entry.totalBytes)}`
      : formatBytes(entry.receivedBytes);
  switch (entry.state) {
    case DownloadState.Progressing: {
      const parts: Array<string> = [amount];
      if (entry.bytesPerSecond > 0) {
        parts.push(`${formatBytes(entry.bytesPerSecond)}/s`);
      }
      if (entry.secondsLeft !== undefined) {
        parts.push(formatTimeLeft(entry.secondsLeft));
      }
      return parts.join(' · ');
    }
    case DownloadState.Paused:
      return `Paused · ${amount}`;
    case DownloadState.AwaitingConfirmation:
      return 'This type of file can harm your computer';
    case DownloadState.Completed:
      return formatBytes(entry.totalBytes > 0 ? entry.totalBytes : entry.receivedBytes);
    case DownloadState.Cancelled:
      return 'Cancelled';
    case DownloadState.Interrupted:
      return entry.canResume ? `Stopped · ${amount}` : 'Failed';
  }
}
