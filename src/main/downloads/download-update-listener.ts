import type { DownloadUpdate } from './download-update';

/**
 * Receives each progress report of a running download.
 */
export type DownloadUpdateListener = (update: DownloadUpdate) => void;
