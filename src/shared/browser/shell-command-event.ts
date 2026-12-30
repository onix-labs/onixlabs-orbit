import type { ShellCommand } from './shell-command';
import type { TabId } from './tab-id';

/**
 * A command from the application menu for the window's page.
 */
export interface ShellCommandEvent {
  readonly command: ShellCommand;
  /** The tab it is about, for a command from a tab's menu. */
  readonly tabId?: TabId | undefined;
}
