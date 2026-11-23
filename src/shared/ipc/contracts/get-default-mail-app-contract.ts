import type { DefaultBrowserState } from '../../browser/default-browser-state';
import { defaultBrowserStateSchema } from '../../browser/default-browser-state-schema';
import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Whether Orbit is the Mac's mail app (email links from other apps open in it), and whether it can
 * become it from here.
 */
export const getDefaultMailAppContract: InvokeContract<EmptyRequest, DefaultBrowserState> = {
  channel: IpcChannel.MailGetDefaultMailApp,
  request: emptyRequestSchema,
  response: defaultBrowserStateSchema,
};
