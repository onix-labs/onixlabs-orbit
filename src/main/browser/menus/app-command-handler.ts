import type { AppCommand } from './app-command';

/**
 * Carries out an application menu command; `position` is the tab for `ShowTab`.
 */
export type AppCommandHandler = (command: AppCommand, position: number) => void;
