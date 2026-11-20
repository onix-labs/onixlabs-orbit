import { Notification } from 'electron';

import { DownloadNotifier } from './download-notifier';

/**
 * {@link DownloadNotifier} over Electron's `Notification`. Silent where the system has no
 * notifications.
 */
export class ElectronDownloadNotifier extends DownloadNotifier {
  public notify(title: string, body: string): void {
    if (Notification.isSupported()) {
      new Notification({ title, body }).show();
    }
  }
}
