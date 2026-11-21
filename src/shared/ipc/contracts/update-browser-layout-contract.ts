import type { BrowserLayout } from '../../browser/browser-layout';
import { browserLayoutSchema } from '../../browser/browser-layout-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Keeps how the browser's side panel is laid out, for the next time a window opens. Answers with
 * the layout kept.
 */
export const updateBrowserLayoutContract: InvokeContract<BrowserLayout, BrowserLayout> = {
  channel: IpcChannel.BrowserUpdateLayout,
  request: browserLayoutSchema,
  response: browserLayoutSchema,
};
