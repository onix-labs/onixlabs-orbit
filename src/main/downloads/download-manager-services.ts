import type { AppLogger } from '../logging/app-logger';
import type { Clock } from './clock';
import type { DownloadConfirmer } from './download-confirmer';
import type { DownloadFiles } from './download-files';
import type { DownloadNotifier } from './download-notifier';
import type { DownloadReporter } from './download-reporter';
import type { DownloadSettingsStore } from './download-settings-store';
import type { DownloadStore } from './download-store';
import type { IdSource } from './id-source';
import type { WindowFocus } from './window-focus';

/**
 * What the download manager works with. Everything that touches Electron, the disk or the clock is
 * here, so tests can hand it fakes.
 */
export interface DownloadManagerServices {
  readonly store: DownloadStore;
  readonly settings: DownloadSettingsStore;
  readonly files: DownloadFiles;
  readonly confirmer: DownloadConfirmer;
  readonly notifier: DownloadNotifier;
  readonly focus: WindowFocus;
  readonly reporter: DownloadReporter;
  readonly clock: Clock;
  readonly ids: IdSource;
  readonly logger: AppLogger;
}
