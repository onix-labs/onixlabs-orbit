import type { BrowserState } from '../browser/browser-state';
import type { BrowserStateListener } from '../browser/browser-state-listener';
import type { NavigateRequest } from '../browser/navigate-request';
import type { NewTabRequest } from '../browser/new-tab-request';
import type { PageBounds } from '../browser/page-bounds';
import type { TabCommandRequest } from '../browser/tab-command-request';
import type { TabRequest } from '../browser/tab-request';
import type { Unsubscribe } from './unsubscribe';

/**
 * The browser tabs of the window that asks. Every method answers with the window's tabs as they
 * now stand.
 */
export interface BrowserApi {
  getState(): Promise<BrowserState>;
  newTab(request: NewTabRequest): Promise<BrowserState>;
  closeTab(request: TabRequest): Promise<BrowserState>;
  activateTab(request: TabRequest): Promise<BrowserState>;
  navigate(request: NavigateRequest): Promise<BrowserState>;
  runCommand(request: TabCommandRequest): Promise<BrowserState>;
  setPageBounds(bounds: PageBounds): Promise<BrowserState>;
  onStateChanged(listener: BrowserStateListener): Unsubscribe;
}
