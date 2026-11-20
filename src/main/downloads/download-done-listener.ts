import type { DownloadOutcome } from './download-outcome';

/**
 * Receives how a download ended.
 */
export type DownloadDoneListener = (outcome: DownloadOutcome) => void;
