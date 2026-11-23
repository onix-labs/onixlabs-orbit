import type { DefaultBrowserState } from '../../browser/default-browser-state';
import { defaultBrowserStateSchema } from '../../browser/default-browser-state-schema';
import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Asks the system to make Orbit the computer's web browser (macOS asks the user to confirm), and
 * answers with how things stand.
 */
export const makeDefaultBrowserContract: InvokeContract<EmptyRequest, DefaultBrowserState> = {
  channel: IpcChannel.BrowserMakeDefaultBrowser,
  request: emptyRequestSchema,
  response: defaultBrowserStateSchema,
};
