import type { DownloadSettings } from './download-settings';

/**
 * Receives the download settings each time they change.
 */
export type DownloadSettingsListener = (settings: DownloadSettings) => void;
