import type { DesktopNotification } from './desktop-notification';

/**
 * Shows the system's notifications. An abstraction over Electron's `Notification`.
 */
export abstract class DesktopNotifier {
  public abstract show(notification: DesktopNotification): void;
}
