import type { ShellCommandEvent } from './shell-command-event';

/**
 * Receives each command the application menu sends the window's page.
 */
export type ShellCommandListener = (event: ShellCommandEvent) => void;
