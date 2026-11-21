import type { WindowMenuRequest } from '../../popups/window-menu-request';
import { windowMenuChoiceSchema } from '../../popups/window-menu-choice-schema';
import { windowMenuRequestSchema } from '../../popups/window-menu-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Shows a menu from one of the asking window's own elements, in its pop-up, over any web page.
 * Answers with the chosen item's id, or nothing.
 */
export const showWindowMenuContract: InvokeContract<WindowMenuRequest, string | undefined> = {
  channel: IpcChannel.ShellShowMenu,
  request: windowMenuRequestSchema,
  response: windowMenuChoiceSchema,
};
