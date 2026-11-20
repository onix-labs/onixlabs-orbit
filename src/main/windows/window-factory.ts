import { BrowserWindow } from 'electron';

import type { AppWindowOptions } from './app-window-options';

/**
 * The only place Orbit creates a window, so the hardened settings are in exactly one place to audit.
 */
export class WindowFactory {
  public constructor(private readonly preloadPath: string) {}

  public create(options: AppWindowOptions): BrowserWindow {
    return new BrowserWindow({
      width: options.width,
      height: options.height,
      minWidth: 640,
      minHeight: 480,
      show: false,
      backgroundColor: options.backgroundColor,
      titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'hidden',
      trafficLightPosition: { x: 14, y: 14 },
      webPreferences: {
        preload: this.preloadPath,
        contextIsolation: true,
        sandbox: true,
        nodeIntegration: false,
        nodeIntegrationInWorker: false,
        nodeIntegrationInSubFrames: false,
        webSecurity: true,
        allowRunningInsecureContent: false,
        webviewTag: false,
        experimentalFeatures: false,
        navigateOnDragDrop: false,
        safeDialogs: true,
        spellcheck: true,
      },
    });
  }
}
