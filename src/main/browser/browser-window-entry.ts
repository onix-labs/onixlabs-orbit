import type { BrowserWindow, Session } from 'electron';

import type { PopupHost } from '../popups/popup-host';
import type { BrowserWindowController } from './window/browser-window-controller';

/**
 * One browser window the browser holds.
 */
export interface BrowserWindowEntry {
  readonly window: BrowserWindow;
  readonly controller: BrowserWindowController;
  readonly popups: PopupHost;
  /** A private window's own session, cleared when it closes. */
  readonly privateSession: Session | undefined;
}
