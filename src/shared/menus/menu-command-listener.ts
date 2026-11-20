import type { MenuCommandRequest } from './menu-command-request';

/**
 * Receives the menu commands sent to this window.
 */
export type MenuCommandListener = (request: MenuCommandRequest) => void;
