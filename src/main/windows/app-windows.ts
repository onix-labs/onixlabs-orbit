import { type BrowserWindow, nativeTheme } from 'electron';

import type { AppWindowListener } from './app-window-listener';
import type { WindowFactory } from './window-factory';

/**
 * Opens Orbit's windows on its own pages, and tells the parts that want to know.
 */
export class AppWindows {
  private readonly listeners: Array<AppWindowListener> = [];

  public constructor(
    private readonly factory: WindowFactory,
    private readonly pageUrl: string,
  ) {}

  public onOpened(listener: AppWindowListener): void {
    this.listeners.push(listener);
  }

  /**
   * Opens a window on one of Orbit's routes.
   * @param route The route inside the app, such as `browser` or `mail`.
   * @param query Extra query parameters for the page, such as `private=1`.
   * @returns Returns the window once its page has loaded.
   */
  public async open(route: string = '', query: Readonly<Record<string, string>> = {}): Promise<BrowserWindow> {
    const window: BrowserWindow = this.factory.create({
      width: 1280,
      height: 820,
      backgroundColor: nativeTheme.shouldUseDarkColors ? '#212529' : '#d8dde2',
    });
    window.once('ready-to-show', (): void => {
      window.show();
    });
    for (const listener of this.listeners) {
      listener(window);
    }
    const url: URL = new URL(route, this.pageUrl);
    for (const [key, value] of Object.entries(query)) {
      url.searchParams.set(key, value);
    }
    await window.loadURL(url.toString());
    return window;
  }
}
