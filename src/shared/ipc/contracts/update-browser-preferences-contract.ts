import type { BrowserPreferences } from '../../browser/browser-preferences';
import { browserPreferencesSchema } from '../../browser/browser-preferences-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Changes the browser's preferences, and answers with those kept. Every window follows them at once.
 */
export const updateBrowserPreferencesContract: InvokeContract<BrowserPreferences, BrowserPreferences> = {
  channel: IpcChannel.BrowserUpdatePreferences,
  request: browserPreferencesSchema,
  response: browserPreferencesSchema,
};
