import * as z from 'zod';
import type { ZodType } from 'zod';

import { suggestionIdSchema } from './suggestion-id-schema';
import type { SuggestionRequest } from './suggestion-request';

/**
 * Checks a {@link SuggestionRequest}.
 */
export const suggestionRequestSchema: ZodType<SuggestionRequest> = z.strictObject({ id: suggestionIdSchema });
