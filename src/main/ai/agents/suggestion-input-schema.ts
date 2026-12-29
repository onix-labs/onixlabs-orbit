import * as z from 'zod';
import type { ZodType } from 'zod';

import type { SuggestionInput } from './suggestion-input';

/**
 * Checks a {@link SuggestionInput}.
 */
export const suggestionInputSchema: ZodType<SuggestionInput> = z.object({
  subjectKey: z.string().min(1).max(500),
  title: z.string().trim().min(1).max(200),
  body: z.string().trim().max(2000),
  actionName: z.string().max(200).optional(),
  actionInput: z.record(z.string(), z.unknown()).optional(),
});
