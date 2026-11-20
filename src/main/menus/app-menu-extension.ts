import type { MenuCommand } from '@shared/menus/menu-command';

import type { AppMenuSection } from './app-menu-section';

/**
 * One item a part (or the shell) adds to the application menu, owned by the browser. Choosing it
 * sends its command to the focused window.
 */
export interface AppMenuExtension {
  readonly section: AppMenuSection;
  readonly label: string;
  /** An Electron accelerator; it must not clash with the browser's own shortcuts. */
  readonly accelerator?: string | undefined;
  readonly command: MenuCommand;
}
