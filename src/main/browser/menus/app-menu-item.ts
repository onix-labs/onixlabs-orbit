import type { MenuCommand } from '@shared/menus/menu-command';

import type { AppCommand } from './app-command';

/**
 * One item of the application menu, before it becomes Electron's. Either a role Electron fills in
 * (Copy, Quit…), one of the browser's commands, an item another part added (sent to the focused
 * window as a menu command), a submenu, or a separator.
 */
export interface AppMenuItem {
  readonly label?: string | undefined;
  readonly role?: string | undefined;
  readonly command?: AppCommand | undefined;
  /** An item another part or the shell added through `AppMenuExtensions`. */
  readonly menuCommand?: MenuCommand | undefined;
  /** For `ShowTab`: which tab, from 1; 9 is the last. */
  readonly position?: number | undefined;
  readonly accelerator?: string | undefined;
  readonly submenu?: ReadonlyArray<AppMenuItem> | undefined;
  readonly isSeparator?: boolean | undefined;
  /** A second shortcut for a command shown elsewhere: in no menu, but its shortcut works. */
  readonly isHidden?: boolean | undefined;
}
