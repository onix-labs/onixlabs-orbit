import * as z from 'zod';
import type { ZodType } from 'zod';

import type { Suggestion } from '../popups/suggestion';
import { suggestionSchema } from '../popups/suggestion-schema';

/**
 * Checks the address bar's suggestions.
 */
export const suggestionsSchema: ZodType<ReadonlyArray<Suggestion>> = z.array(suggestionSchema).max(20);
