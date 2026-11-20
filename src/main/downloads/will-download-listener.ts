import type { DownloadHandle } from './download-handle';

/**
 * Receives each download a session starts, with the address of the page that started it when there
 * was one.
 */
export type WillDownloadListener = (handle: DownloadHandle, pageUrl: string | undefined) => void;
