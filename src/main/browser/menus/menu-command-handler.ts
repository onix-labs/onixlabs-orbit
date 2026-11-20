import type { MenuCommand } from '@shared/menus/menu-command';

/**
 * Carries out an item another part added to the application menu.
 */
export type MenuCommandHandler = (command: MenuCommand) => void;
