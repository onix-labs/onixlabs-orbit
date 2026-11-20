import type { DownloadEntry } from './download-entry';

/**
 * Receives one download each time it changes.
 */
export type DownloadEntryListener = (entry: DownloadEntry) => void;
