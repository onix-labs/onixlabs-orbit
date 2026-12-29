import * as z from 'zod';

import type { Suggestion } from '../../ai/suggestion';
import { suggestionSchema } from '../../ai/suggestion-schema';
import type { EventContract } from '../event-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Tells every window which suggestions are open.
 */
export const suggestionsChangedContract: EventContract<ReadonlyArray<Suggestion>> = {
  channel: IpcChannel.AiSuggestionsChanged,
  payload: z.array(suggestionSchema),
};
