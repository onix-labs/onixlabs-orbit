import { DownloadCommand } from '@shared/downloads/download-command';

import type { DownloadCommandOption } from './download-command-option';

/**
 * Every command's button, by command.
 */
export const downloadCommandOptions: ReadonlyMap<DownloadCommand, DownloadCommandOption> = new Map<
  DownloadCommand,
  DownloadCommandOption
>([
  [DownloadCommand.Pause, { command: DownloadCommand.Pause, label: 'Pause', icon: 'player-pause' }],
  [DownloadCommand.Resume, { command: DownloadCommand.Resume, label: 'Resume', icon: 'player-play' }],
  [DownloadCommand.Cancel, { command: DownloadCommand.Cancel, label: 'Cancel', icon: 'x' }],
  [DownloadCommand.Retry, { command: DownloadCommand.Retry, label: 'Retry', icon: 'refresh' }],
  [DownloadCommand.Open, { command: DownloadCommand.Open, label: 'Open', icon: 'external-link' }],
  [DownloadCommand.Reveal, { command: DownloadCommand.Reveal, label: 'Show in Finder', icon: 'folder-search' }],
  [DownloadCommand.Remove, { command: DownloadCommand.Remove, label: 'Remove from list', icon: 'trash' }],
  [DownloadCommand.Keep, { command: DownloadCommand.Keep, label: 'Keep', icon: 'check' }],
  [DownloadCommand.Discard, { command: DownloadCommand.Discard, label: 'Discard', icon: 'trash-x' }],
]);
