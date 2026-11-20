import { browserStateSchema } from '../../browser/browser-state-schema';
import type { BrowserState } from '../../browser/browser-state';
import { windowLockSchema } from '../../browser/window-lock-schema';
import type { WindowLock } from '../../browser/window-lock';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Changes what the asking window's lock holds still.
 */
export const setWindowLockContract: InvokeContract<WindowLock, BrowserState> = {
  channel: IpcChannel.BrowserSetWindowLock,
  request: windowLockSchema,
  response: browserStateSchema,
};
