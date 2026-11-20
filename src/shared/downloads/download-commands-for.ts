import { DownloadCommand } from './download-command';
import type { DownloadEntry } from './download-entry';
import { DownloadState } from './download-state';

/**
 * The commands that make sense for a download as it stands, in the order a row shows them. The main
 * process refuses the others, so a stale window can't, say, open a file that was cancelled.
 * @param entry The download.
 * @returns Returns the commands.
 */
export function downloadCommandsFor(entry: DownloadEntry): ReadonlyArray<DownloadCommand> {
  switch (entry.state) {
    case DownloadState.Progressing:
      return [DownloadCommand.Pause, DownloadCommand.Cancel];
    case DownloadState.Paused:
      return [DownloadCommand.Resume, DownloadCommand.Cancel];
    case DownloadState.AwaitingConfirmation:
      return [DownloadCommand.Keep, DownloadCommand.Discard];
    case DownloadState.Completed:
      return [DownloadCommand.Open, DownloadCommand.Reveal, DownloadCommand.Remove];
    case DownloadState.Cancelled:
      return [DownloadCommand.Retry, DownloadCommand.Remove];
    case DownloadState.Interrupted:
      return entry.canResume
        ? [DownloadCommand.Resume, DownloadCommand.Retry, DownloadCommand.Remove]
        : [DownloadCommand.Retry, DownloadCommand.Remove];
  }
}
