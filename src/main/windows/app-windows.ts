import { PopupMode } from '@shared/popups/popup-mode';
import type { BrowserWindow } from 'electron';

import type { AppWindowListener } from './app-window-listener';
import type { ChildWindowOptions } from './child-window-options';
import type { WindowFactory } from './window-factory';

/**
 * Opens Orbit's windows on its own pages, and tells the parts that want to know.
 */
export class AppWindows {
  private readonly listeners: Array<AppWindowListener> = [];

  /**
   * @param factory Makes the windows.
   * @param pageUrl Where Orbit's pages are served.
   * @param background The colour a new window is filled with before its page draws.
   */
  public constructor(
    private readonly factory: WindowFactory,
    private readonly pageUrl: string,
    private readonly background: () => string,
  ) {}

  /** The colour a new window is filled with before its page draws, matching Orbit's scheme. */
  public backgroundColour(): string {
    return this.background();
  }

  public onOpened(listener: AppWindowListener): void {
    this.listeners.push(listener);
  }

  /**
   * Opens a window on one of Orbit's routes.
   * @param route The route inside the app, such as `browser` or `mail`.
   * @param query Extra query parameters for the page, such as `private=1`.
   * @param prepare Called with the new window before it is announced to `onOpened` listeners, so
   * whoever opened it can tie what it is for to this window and no other.
   * @returns Returns the window once its page has loaded.
   */
  public async open(
    route: string = '',
    query: Readonly<Record<string, string>> = {},
    prepare?: (window: BrowserWindow) => void,
  ): Promise<BrowserWindow> {
    const window: BrowserWindow = this.factory.create({
      width: 1280,
      height: 820,
      backgroundColor: this.background(),
    });
    window.once('ready-to-show', (): void => {
      window.show();
    });
    prepare?.(window);
    for (const listener of this.listeners) {
      listener(window);
    }
    await window.loadURL(this.urlFor(route, query));
    return window;
  }

  /**
   * Makes a pop-up window over another, on Orbit's `/popup` route. It stays hidden until the pop-up
   * host has something to show in it.
   * @param parent The window it belongs to.
   * @param mode Whether it takes the keyboard.
   * @returns Returns the window; its page loads in the background.
   */
  public openPopup(parent: BrowserWindow, mode: PopupMode): BrowserWindow {
    const window: BrowserWindow = this.factory.createPopup(
      parent,
      mode === PopupMode.Interactive,
      mode === PopupMode.Status,
    );
    void this.loadQuietly(window, this.urlFor('popup', { mode }));
    return window;
  }

  /**
   * Opens a window that belongs to another, on one of Orbit's routes. Not announced to `onOpened`
   * listeners: it is not a window of its own for the parts to fill.
   * @param parent The window it belongs to.
   * @param route The route inside the app.
   * @param options Where it goes.
   * @returns Returns the window; it shows once its page is ready.
   */
  public openChild(parent: BrowserWindow, route: string, options: ChildWindowOptions): BrowserWindow {
    const window: BrowserWindow = this.factory.createChild(parent, options);
    window.once('ready-to-show', (): void => {
      window.show();
    });
    void this.loadQuietly(window, this.urlFor(route, {}));
    return window;
  }

  /**
   * Opens the quick-add window on Orbit's `/todos/quick-add` route. Not announced to `onOpened`
   * listeners: it is not a window for the parts to fill.
   * @param options Where it goes.
   * @returns Returns the window; it shows once its page is ready.
   */
  public openQuickAdd(options: ChildWindowOptions): BrowserWindow {
    const window: BrowserWindow = this.factory.createQuickAdd(options);
    void this.loadQuietly(window, this.urlFor('todos/quick-add', {}));
    return window;
  }

  private urlFor(route: string, query: Readonly<Record<string, string>>): string {
    const url: URL = new URL(route, this.pageUrl);
    for (const [key, value] of Object.entries(query)) {
      url.searchParams.set(key, value);
    }
    return url.toString();
  }

  // A window closed while its page loads rejects the load; there is nothing left to show it in.
  private async loadQuietly(window: BrowserWindow, url: string): Promise<void> {
    try {
      await window.loadURL(url);
    } catch {
      // The window went away first.
    }
  }
}
