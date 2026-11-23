import type { BrowserPreferences } from '../../browser/browser-preferences';
import { browserPreferencesSchema } from '../../browser/browser-preferences-schema';
import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Reads the browser's preferences, such as what PDF links do.
 */
export const getBrowserPreferencesContract: InvokeContract<EmptyRequest, BrowserPreferences> = {
  channel: IpcChannel.BrowserGetPreferences,
  request: emptyRequestSchema,
  response: browserPreferencesSchema,
};
