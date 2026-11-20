import type { PopupAnchor } from '../popups/popup-anchor';

/**
 * What the user has typed in the address bar so far, and where the address bar is, so the
 * suggestions can be shown under it.
 */
export interface SuggestRequest {
  readonly input: string;
  readonly anchor: PopupAnchor;
  /** The row the arrow keys have moved to, or -1. */
  readonly selectedIndex: number;
}
