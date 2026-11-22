import { Notification } from 'electron';

import { BackupAlerts } from './backup-alerts';

/**
 * {@link BackupAlerts} as a desktop notification.
 */
export class ElectronBackupAlerts extends BackupAlerts {
  public failing(message: string): void {
    if (Notification.isSupported()) {
      new Notification({ title: 'Orbit’s backups are failing', body: message }).show();
    }
  }
}
