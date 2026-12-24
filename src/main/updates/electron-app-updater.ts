import { app, autoUpdater } from 'electron';

import type { AppLogger } from '../logging/app-logger';
import { AppUpdater } from './app-updater';
import { UpdateRefusedError } from './update-refused-error';

/** What Squirrel.Mac calls a failed signature check. */
const signatureErrors: string = 'SQRLCodeSignatureErrorDomain';
/** How long putting the update in may take before Orbit simply closes; it then goes in by itself. */
const restartTimeout: number = 30_000;

/**
 * {@link AppUpdater} over Electron's own updater (Squirrel.Mac). It refuses an update not signed as
 * the running Orbit is and, with `ElectronSquirrelPreventDowngrades` in the app's Info.plist, one
 * that is older. One downloaded goes in when Orbit closes, however it closes.
 */
export class ElectronAppUpdater extends AppUpdater {
  private isListening: boolean = false;

  public constructor(private readonly logger: AppLogger) {
    super();
  }

  // No time limit of Orbit's own: Squirrel can't be stopped, and gives up itself when a download stalls.
  public async download(feedUrl: string): Promise<void> {
    this.listen();
    const stopped: AbortController = new AbortController();
    try {
      await new Promise<void>((resolve: () => void, reject: (error: Error) => void): void => {
        const nothing: () => void = (): void => {
          reject(new Error('The updater found nothing newer.'));
        };
        const failed: (error: Error) => void = (error: Error): void => {
          const isRefused: boolean = 'domain' in error && error.domain === signatureErrors;
          reject(isRefused ? new UpdateRefusedError({ cause: error }) : error);
        };
        autoUpdater.on('update-downloaded', resolve);
        autoUpdater.on('update-not-available', nothing);
        autoUpdater.on('error', failed);
        stopped.signal.addEventListener('abort', (): void => {
          autoUpdater.off('update-downloaded', resolve);
          autoUpdater.off('update-not-available', nothing);
          autoUpdater.off('error', failed);
        });
        autoUpdater.setFeedURL({ url: feedUrl, serverType: 'json' });
        autoUpdater.checkForUpdates();
      });
    } finally {
      stopped.abort();
    }
  }

  public restart(): void {
    const timer: ReturnType<typeof setTimeout> = setTimeout((): void => {
      app.quit();
    }, restartTimeout);
    autoUpdater.once('error', (): void => {
      clearTimeout(timer);
      app.relaunch();
      app.quit();
    });
    autoUpdater.quitAndInstall();
  }

  // An `error` event nothing listens for would be thrown, so one that comes late is only logged.
  private listen(): void {
    if (!this.isListening) {
      this.isListening = true;
      autoUpdater.on('error', (error: Error): void => {
        this.logger.warn('updates', 'The updater failed.', error);
      });
    }
  }
}
