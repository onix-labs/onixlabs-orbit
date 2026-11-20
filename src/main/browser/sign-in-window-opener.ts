import type { BrowserWindow, BrowserWindowConstructorOptions, WebContents } from 'electron';

/**
 * Opens the sign-in windows pages ask for. Electron hands over the new page's web contents, already
 * linked to its opener; the opener draws it in a window of its own with an address strip.
 */
export abstract class SignInWindowOpener {
  /**
   * @param parent The window of the page that asked.
   * @param options What Electron prepared, including the new page's web contents.
   * @returns Returns the web contents Electron prepared.
   */
  public abstract open(parent: BrowserWindow, options: BrowserWindowConstructorOptions): WebContents;
}
