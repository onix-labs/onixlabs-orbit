import type { BrowserWindow, WebContents } from 'electron';

/**
 * A sign-in window and the page in it.
 */
export interface SignInWindowEntry {
  readonly window: BrowserWindow;
  readonly page: WebContents;
  /** The Orbit window whose page opened it. */
  readonly parent: BrowserWindow;
}
