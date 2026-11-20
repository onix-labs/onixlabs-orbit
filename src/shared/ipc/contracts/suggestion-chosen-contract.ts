import type { Suggestion } from '../../popups/suggestion';
import { suggestionSchema } from '../../popups/suggestion-schema';
import type { EventContract } from '../event-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Tells a window which suggestion under its address bar was clicked.
 */
export const suggestionChosenContract: EventContract<Suggestion> = {
  channel: IpcChannel.BrowserSuggestionChosen,
  payload: suggestionSchema,
};
