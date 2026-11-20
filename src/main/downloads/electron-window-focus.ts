import { BrowserWindow } from 'electron';

import { WindowFocus } from './window-focus';

/**
 * {@link WindowFocus} over Electron's windows. A window counts as focused while the user is in any
 * part of it, its web pages included.
 */
export class ElectronWindowFocus extends WindowFocus {
  public focusedWindowId(): number | undefined {
    const window: BrowserWindow | null = BrowserWindow.getFocusedWindow();
    return window === null || window.isDestroyed() ? undefined : window.webContents.id;
  }
}
