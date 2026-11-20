/**
 * Shows a desktop notification. An abstraction over Electron's `Notification`.
 */
export abstract class DownloadNotifier {
  public abstract notify(title: string, body: string): void;
}
