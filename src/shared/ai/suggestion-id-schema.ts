import * as z from 'zod';
import type { ZodType } from 'zod';

import { isSuggestionId } from './is-suggestion-id';
import type { SuggestionId } from './suggestion-id';

/**
 * Checks a {@link SuggestionId}.
 */
export const suggestionIdSchema: ZodType<SuggestionId> = z.custom<SuggestionId>(isSuggestionId, {
  message: 'Not a suggestion id.',
});
