import type { BrowserLayout } from '../../browser/browser-layout';
import { browserLayoutSchema } from '../../browser/browser-layout-schema';
import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Reads how the browser's side panel is laid out: its width and its folded sections.
 */
export const getBrowserLayoutContract: InvokeContract<EmptyRequest, BrowserLayout> = {
  channel: IpcChannel.BrowserGetLayout,
  request: emptyRequestSchema,
  response: browserLayoutSchema,
};
