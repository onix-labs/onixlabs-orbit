import type { DownloadCommand } from './download-command';

/**
 * Asks for something to be done to one download.
 */
export interface DownloadCommandRequest {
  readonly id: string;
  readonly command: DownloadCommand;
}
