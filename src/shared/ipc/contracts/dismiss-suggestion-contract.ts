import type { Suggestion } from '../../ai/suggestion';
import type { SuggestionRequest } from '../../ai/suggestion-request';
import { suggestionRequestSchema } from '../../ai/suggestion-request-schema';
import { suggestionSchema } from '../../ai/suggestion-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Dismisses a suggestion for good.
 */
export const dismissSuggestionContract: InvokeContract<SuggestionRequest, Suggestion> = {
  channel: IpcChannel.AiDismissSuggestion,
  request: suggestionRequestSchema,
  response: suggestionSchema,
};
