import { z, type ZodType } from 'zod';

import { SuggestionKind } from './suggestion-kind';
import type { Suggestion } from './suggestion';

/**
 * Checks a {@link Suggestion}.
 */
export const suggestionSchema: ZodType<Suggestion> = z.strictObject({
  kind: z.enum(SuggestionKind),
  title: z.string().max(2000),
  url: z.string().max(8192),
});
