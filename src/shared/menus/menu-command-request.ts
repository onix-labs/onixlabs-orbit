import type { MenuCommand } from './menu-command';

/**
 * A menu command sent to one window.
 */
export interface MenuCommandRequest {
  readonly command: MenuCommand;
  /**
   * For New Message: a `mailto:` link to fill the message from, as a link in a web page (or another
   * app) gives it.
   */
  readonly mailto?: string | undefined;
}
