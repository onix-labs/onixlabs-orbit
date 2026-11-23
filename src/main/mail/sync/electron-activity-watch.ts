import { app, BrowserWindow, powerMonitor } from 'electron';

import type { MailSyncPace } from './mail-sync-pace';

/**
 * Tells the mail sync pace what the user is doing, from Electron: a window coming to the front or
 * leaving it, and the computer waking. Works with no Orbit window open, as it listens in the main
 * process.
 */
export class ElectronActivityWatch {
  public start(pace: MailSyncPace): void {
    app.on('browser-window-focus', (): void => {
      pace.windowFocused();
    });
    app.on('browser-window-blur', (): void => {
      // Moving between Orbit's own windows blurs one before focusing the next.
      setImmediate((): void => {
        if (BrowserWindow.getFocusedWindow() === null) {
          pace.windowsBlurred();
        }
      });
    });
    powerMonitor.on('resume', (): void => {
      pace.resumed();
    });
    powerMonitor.on('unlock-screen', (): void => {
      pace.resumed();
    });
  }
}
