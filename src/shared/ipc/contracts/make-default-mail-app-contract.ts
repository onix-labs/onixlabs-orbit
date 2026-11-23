import type { DefaultBrowserState } from '../../browser/default-browser-state';
import { defaultBrowserStateSchema } from '../../browser/default-browser-state-schema';
import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Makes Orbit the Mac's mail app, where the installed app can, and answers how it stands.
 */
export const makeDefaultMailAppContract: InvokeContract<EmptyRequest, DefaultBrowserState> = {
  channel: IpcChannel.MailMakeDefaultMailApp,
  request: emptyRequestSchema,
  response: defaultBrowserStateSchema,
};
