import type { SearchSettings } from '../../browser/search-settings';
import { searchSettingsSchema } from '../../browser/search-settings-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Changes how the browser searches, and answers with the settings kept. Every window's next search
 * uses them.
 */
export const updateSearchSettingsContract: InvokeContract<SearchSettings, SearchSettings> = {
  channel: IpcChannel.BrowserUpdateSearchSettings,
  request: searchSettingsSchema,
  response: searchSettingsSchema,
};
