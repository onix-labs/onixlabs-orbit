import type { PopupAnchor } from '../popups/popup-anchor';
import type { TabId } from './tab-id';

/**
 * A request for a pop-up about one tab, opening from something in the window.
 */
export interface TabAnchorRequest {
  readonly tabId: TabId;
  readonly anchor: PopupAnchor;
}
