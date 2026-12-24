import { Notification } from 'electron';

import { UpdateAlerts } from './update-alerts';

/**
 * {@link UpdateAlerts} as a desktop notification; clicking it opens Settings › General.
 */
export class ElectronUpdateAlerts extends UpdateAlerts {
  // Held so it isn't thrown away, and its click with it, while it is on the screen.
  private notification: Notification | undefined = undefined;

  public constructor(private readonly open: () => void) {
    super();
  }

  public available(version: string): void {
    this.show(
      `Orbit ${version} is out`,
      'Download it from Settings. Your Mac will ask for an administrator’s password.',
    );
  }

  public ready(version: string): void {
    this.show(
      `Orbit ${version} is ready`,
      'It goes in when you next quit Orbit. To have it now, restart from Settings.',
    );
  }

  private show(title: string, body: string): void {
    if (!Notification.isSupported()) {
      return;
    }
    this.notification = new Notification({ title, body });
    this.notification.on('click', this.open);
    this.notification.show();
  }
}
