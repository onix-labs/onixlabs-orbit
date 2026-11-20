import type { Suggestion } from '../../popups/suggestion';
import { suggestRequestSchema } from '../../browser/suggest-request-schema';
import type { SuggestRequest } from '../../browser/suggest-request';
import { suggestionsSchema } from '../../browser/suggestions-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Suggests what the user may be typing in the address bar, and shows the suggestions under it.
 * Answers with them, so the arrow keys can move through them.
 */
export const suggestContract: InvokeContract<SuggestRequest, ReadonlyArray<Suggestion>> = {
  channel: IpcChannel.BrowserSuggest,
  request: suggestRequestSchema,
  response: suggestionsSchema,
};
