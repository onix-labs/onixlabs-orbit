import type { AppCommand } from './app-command';

/**
 * One item of the application menu, before it becomes Electron's. Either a role Electron fills in
 * (Copy, Quit…), one of Orbit's commands, a submenu, or a separator.
 */
export interface AppMenuItem {
  readonly label?: string | undefined;
  readonly role?: string | undefined;
  readonly command?: AppCommand | undefined;
  /** For `ShowTab`: which tab, from 1; 9 is the last. */
  readonly position?: number | undefined;
  readonly accelerator?: string | undefined;
  readonly submenu?: ReadonlyArray<AppMenuItem> | undefined;
  readonly isSeparator?: boolean | undefined;
}
