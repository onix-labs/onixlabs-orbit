import * as z from 'zod';
import type { ZodType } from 'zod';

import { conversationIdSchema } from './conversation-id-schema';
import { orbitPartNameSchema } from './orbit-part-name-schema';
import type { Suggestion } from './suggestion';
import { suggestionIdSchema } from './suggestion-id-schema';
import { SuggestionStatus } from './suggestion-status';

/**
 * Checks a {@link Suggestion}.
 */
export const suggestionSchema: ZodType<Suggestion> = z.object({
  id: suggestionIdSchema,
  agent: orbitPartNameSchema,
  subjectKey: z.string(),
  title: z.string(),
  body: z.string(),
  actionName: z.union([z.string(), z.undefined()]),
  actionInput: z.union([z.string(), z.undefined()]),
  status: z.enum(SuggestionStatus),
  outcome: z.string(),
  conversationId: z.union([conversationIdSchema, z.undefined()]),
  createdAt: z.string(),
  updatedAt: z.string(),
});
