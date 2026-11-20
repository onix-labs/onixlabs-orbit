import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import { emptyResponseSchema } from '../empty-response-schema';
import type { EmptyResponse } from '../empty-response';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Hides the address bar's suggestions.
 */
export const hideSuggestionsContract: InvokeContract<EmptyRequest, EmptyResponse> = {
  channel: IpcChannel.BrowserHideSuggestions,
  request: emptyRequestSchema,
  response: emptyResponseSchema,
};
