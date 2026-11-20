import type { MenuCommand } from './menu-command';

/**
 * A menu command sent to one window.
 */
export interface MenuCommandRequest {
  readonly command: MenuCommand;
}
