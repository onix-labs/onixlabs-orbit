import { browserStateSchema } from '../../browser/browser-state-schema';
import type { BrowserState } from '../../browser/browser-state';
import type { EventContract } from '../event-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Tells a window that its tabs changed: a page loaded, a title arrived, a tab opened or closed.
 */
export const browserStateChangedContract: EventContract<BrowserState> = {
  channel: IpcChannel.BrowserStateChanged,
  payload: browserStateSchema,
};
