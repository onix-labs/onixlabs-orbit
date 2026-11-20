import type { BrowserWindow, BrowserWindowConstructorOptions, WebContents } from 'electron';

import { SignInWindowOpener } from '../sign-in-window-opener';

/**
 * Lends the browser's sign-in windows to the dock, which starts after the browser: a docked app's
 * sign-in pop-up then gets the same real window with Orbit's address strip as a tab's does.
 */
export class SignInWindowsSlot extends SignInWindowOpener {
  private opener: SignInWindowOpener | undefined = undefined;

  public provide(opener: SignInWindowOpener): void {
    if (this.opener !== undefined) {
      throw new Error('The sign-in windows were already provided.');
    }
    this.opener = opener;
  }

  public open(parent: BrowserWindow, options: BrowserWindowConstructorOptions): WebContents {
    // Electron reports a throw here as a failed window.open in the page, which is right: there is
    // nowhere to show the sign-in yet.
    if (this.opener === undefined) {
      throw new Error('The browser has not provided its sign-in windows yet.');
    }
    return this.opener.open(parent, options);
  }
}
