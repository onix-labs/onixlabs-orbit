import type { DownloadCommand } from '@shared/downloads/download-command';

/**
 * How a row shows one command: its icon button and the label read out for it.
 */
export interface DownloadCommandOption {
  readonly command: DownloadCommand;
  readonly label: string;
  readonly icon: string;
}
