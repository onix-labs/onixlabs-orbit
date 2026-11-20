import type { SearchSettings } from '../../browser/search-settings';
import { searchSettingsSchema } from '../../browser/search-settings-schema';
import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Reads how the browser searches: the engine and whether the address bar asks for suggestions.
 */
export const getSearchSettingsContract: InvokeContract<EmptyRequest, SearchSettings> = {
  channel: IpcChannel.BrowserGetSearchSettings,
  request: emptyRequestSchema,
  response: searchSettingsSchema,
};
