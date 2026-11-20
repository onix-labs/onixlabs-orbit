import { browserStateSchema } from '../../browser/browser-state-schema';
import type { BrowserState } from '../../browser/browser-state';
import { pageBoundsSchema } from '../../browser/page-bounds-schema';
import type { PageBounds } from '../../browser/page-bounds';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Tells the main process where to draw the active tab's page.
 */
export const setPageBoundsContract: InvokeContract<PageBounds, BrowserState> = {
  channel: IpcChannel.BrowserSetPageBounds,
  request: pageBoundsSchema,
  response: browserStateSchema,
};
