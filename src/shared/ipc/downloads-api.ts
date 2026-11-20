import type { DownloadCommandRequest } from '../downloads/download-command-request';
import type { DownloadEntryListener } from '../downloads/download-entry-listener';
import type { DownloadList } from '../downloads/download-list';
import type { DownloadListListener } from '../downloads/download-list-listener';
import type { DownloadSettings } from '../downloads/download-settings';
import type { DownloadSettingsListener } from '../downloads/download-settings-listener';
import type { DownloadSettingsUpdate } from '../downloads/download-settings-update';
import type { Unsubscribe } from './unsubscribe';

/**
 * The downloads from every web session, and how they are saved.
 */
export interface DownloadsApi {
  list(): Promise<DownloadList>;
  run(request: DownloadCommandRequest): Promise<DownloadList>;
  clearFinished(): Promise<DownloadList>;
  /** The downloads the last run left unfinished; non-empty once per run (see the contract). */
  takeResumeOffer(): Promise<DownloadList>;
  getSettings(): Promise<DownloadSettings>;
  updateSettings(update: DownloadSettingsUpdate): Promise<DownloadSettings>;
  chooseFolder(): Promise<DownloadSettings>;
  onEntryChanged(listener: DownloadEntryListener): Unsubscribe;
  onListChanged(listener: DownloadListListener): Unsubscribe;
  onDangerDetected(listener: DownloadEntryListener): Unsubscribe;
  onSettingsChanged(listener: DownloadSettingsListener): Unsubscribe;
}
