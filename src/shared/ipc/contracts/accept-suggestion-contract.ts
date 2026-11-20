import type { Suggestion } from '../../ai/suggestion';
import type { SuggestionRequest } from '../../ai/suggestion-request';
import { suggestionRequestSchema } from '../../ai/suggestion-request-schema';
import { suggestionSchema } from '../../ai/suggestion-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Accepts a suggestion: its action runs through the approval gate.
 */
export const acceptSuggestionContract: InvokeContract<SuggestionRequest, Suggestion> = {
  channel: IpcChannel.AiAcceptSuggestion,
  request: suggestionRequestSchema,
  response: suggestionSchema,
};
