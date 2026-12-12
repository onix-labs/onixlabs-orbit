import { dirname, join } from 'node:path';

import { BrowserWindow, type WebPreferences } from 'electron';

import type { AppWindowOptions } from './app-window-options';
import type { ChildWindowOptions } from './child-window-options';

/**
 * The only place Orbit creates a window, so the hardened settings are in exactly one place to audit.
 */
export class WindowFactory {
  // Every preload is bundled into the same folder, so the pop-up preload sits beside the main one.
  private readonly popupPreloadPath: string;

  public constructor(private readonly preloadPath: string) {
    this.popupPreloadPath = join(dirname(preloadPath), 'popup-preload.js');
  }

  public create(options: AppWindowOptions): BrowserWindow {
    return new BrowserWindow({
      width: options.width,
      height: options.height,
      minWidth: 640,
      minHeight: 480,
      show: false,
      backgroundColor: options.backgroundColor,
      titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'hidden',
      // Down and in by the same amount, so the buttons sit level with the browser's tabs.
      trafficLightPosition: { x: 18, y: 18 },
      webPreferences: this.hardened(this.preloadPath, true),
    });
  }

  /**
   * A borderless, transparent window over another, for menus, dialogs, suggestions and notices that
   * must appear above a web page. Its preload exposes only the pop-up API.
   * @param parent The window it belongs to.
   * @param isInteractive Whether it may take the keyboard; suggestions and notices never do.
   * @param ignoresPointer Whether the pointer passes through it to the page under it, as for the
   * link address shown at the foot of the page while the pointer is on the link.
   * @returns Returns the hidden window.
   */
  public createPopup(parent: BrowserWindow, isInteractive: boolean, ignoresPointer: boolean = false): BrowserWindow {
    const window: BrowserWindow = new BrowserWindow({
      parent,
      show: false,
      frame: false,
      transparent: true,
      backgroundColor: '#00000000',
      hasShadow: false,
      resizable: false,
      movable: false,
      minimizable: false,
      maximizable: false,
      fullscreenable: false,
      skipTaskbar: true,
      focusable: isInteractive,
      roundedCorners: false,
      width: 1,
      height: 1,
      // A pop-up lays itself out while hidden, and shows only once it has told its size. Left to
      // pause hidden pages, Chromium could freeze one hidden again soon after it showed (in about one
      // run in three of a test that opens a second menu at once), and no menu or prompt of its window
      // would open after that.
      webPreferences: { ...this.hardened(this.popupPreloadPath, false), backgroundThrottling: false },
    });
    if (ignoresPointer) {
      window.setIgnoreMouseEvents(true);
    }
    return window;
  }

  /**
   * A small framed window that belongs to another, such as a sign-in pop-up a page opened. It shows
   * one of Orbit's pages (the address strip); the web page is laid into it by the main process.
   * @param parent The window that opened it.
   * @param options Its size and colour.
   * @returns Returns the hidden window.
   */
  public createChild(parent: BrowserWindow, options: ChildWindowOptions): BrowserWindow {
    return new BrowserWindow({
      parent,
      x: options.x,
      y: options.y,
      width: options.width,
      height: options.height,
      minWidth: 320,
      minHeight: 240,
      show: false,
      backgroundColor: options.backgroundColor,
      webPreferences: this.hardened(this.preloadPath, true),
    });
  }

  /**
   * The small quick-add window, over whatever app is in front. On macOS it is a panel that takes
   * the keyboard without bringing Orbit forward, so when it closes the app the user was in still
   * has the keyboard; it shows on every desktop, over full-screen apps too.
   * @param options Where it goes.
   * @returns Returns the hidden window.
   */
  public createQuickAdd(options: ChildWindowOptions): BrowserWindow {
    const window: BrowserWindow = new BrowserWindow({
      ...(process.platform === 'darwin' ? { type: 'panel' } : {}),
      x: options.x,
      y: options.y,
      width: options.width,
      height: options.height,
      show: false,
      frame: false,
      resizable: false,
      movable: true,
      minimizable: false,
      maximizable: false,
      fullscreenable: false,
      skipTaskbar: true,
      alwaysOnTop: true,
      backgroundColor: options.backgroundColor,
      webPreferences: this.hardened(this.preloadPath, true),
    });
    window.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
    return window;
  }

  private hardened(preload: string, spellcheck: boolean): WebPreferences {
    return {
      preload,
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
      spellcheck,
    };
  }
}
