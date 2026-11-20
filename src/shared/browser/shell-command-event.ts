import type { ShellCommand } from './shell-command';

/**
 * A command from the application menu for the window's page.
 */
export interface ShellCommandEvent {
  readonly command: ShellCommand;
}
