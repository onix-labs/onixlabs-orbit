import type { DefaultBrowserState } from '../../browser/default-browser-state';
import { defaultBrowserStateSchema } from '../../browser/default-browser-state-schema';
import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Reads whether Orbit is the computer's web browser.
 */
export const getDefaultBrowserContract: InvokeContract<EmptyRequest, DefaultBrowserState> = {
  channel: IpcChannel.BrowserGetDefaultBrowser,
  request: emptyRequestSchema,
  response: defaultBrowserStateSchema,
};
