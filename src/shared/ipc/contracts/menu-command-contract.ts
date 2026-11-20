import type { MenuCommandRequest } from '../../menus/menu-command-request';
import { menuCommandRequestSchema } from '../../menus/menu-command-request-schema';
import type { EventContract } from '../event-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Asks the focused window to carry out an application menu item a part or the shell contributed,
 * such as Go › Mail or File › New Message.
 */
export const menuCommandContract: EventContract<MenuCommandRequest> = {
  channel: IpcChannel.AppMenuCommand,
  payload: menuCommandRequestSchema,
};
