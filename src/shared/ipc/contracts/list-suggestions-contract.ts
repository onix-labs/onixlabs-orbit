import * as z from 'zod';

import type { Suggestion } from '../../ai/suggestion';
import type { SuggestionListRequest } from '../../ai/suggestion-list-request';
import { suggestionListRequestSchema } from '../../ai/suggestion-list-request-schema';
import { suggestionSchema } from '../../ai/suggestion-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Lists the agents' suggestions, newest first.
 */
export const listSuggestionsContract: InvokeContract<SuggestionListRequest, ReadonlyArray<Suggestion>> = {
  channel: IpcChannel.AiListSuggestions,
  request: suggestionListRequestSchema,
  response: z.array(suggestionSchema),
};
