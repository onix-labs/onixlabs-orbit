import type { PopupAnchor } from '../popups/popup-anchor';

/**
 * A request for a pop-up that opens from something in the window, such as a button.
 */
export interface AnchorRequest {
  readonly anchor: PopupAnchor;
}
