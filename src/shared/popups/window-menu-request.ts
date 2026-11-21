import type { MenuEntry } from './menu-entry';
import type { PopupAnchor } from './popup-anchor';
import type { PopupPlacement } from './popup-placement';

/**
 * A menu one of Orbit's windows asks to show from one of its own elements, in the window's pop-up,
 * so it opens over a web page rather than under it.
 */
export interface WindowMenuRequest {
  readonly anchor: PopupAnchor;
  readonly placement: PopupPlacement;
  /** The menu's name for screen readers. */
  readonly label: string;
  readonly entries: ReadonlyArray<MenuEntry>;
}
