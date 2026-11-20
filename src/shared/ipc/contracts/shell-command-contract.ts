import { shellCommandEventSchema } from '../../browser/shell-command-event-schema';
import type { ShellCommandEvent } from '../../browser/shell-command-event';
import type { EventContract } from '../event-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Asks a window's page to do something from the application menu, such as focusing the address bar.
 */
export const shellCommandContract: EventContract<ShellCommandEvent> = {
  channel: IpcChannel.BrowserShellCommand,
  payload: shellCommandEventSchema,
};
