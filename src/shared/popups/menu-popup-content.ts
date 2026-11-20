import type { MenuEntry } from './menu-entry';
import type { PopupKind } from './popup-kind';

/**
 * A menu over the page: a context menu, the tab menu, the browser menu.
 */
export interface MenuPopupContent {
  readonly kind: PopupKind.Menu;
  readonly sequence: number;
  /** Read by screen readers as the menu's name. */
  readonly label: string;
  readonly entries: ReadonlyArray<MenuEntry>;
}
