import type { DownloadList } from './download-list';

/**
 * Receives the whole list when downloads are removed, or come back after a restart.
 */
export type DownloadListListener = (list: DownloadList) => void;
