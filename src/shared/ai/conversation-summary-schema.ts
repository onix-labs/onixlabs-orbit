import * as z from 'zod';
import type { ZodType } from 'zod';

import { conversationIdSchema } from './conversation-id-schema';
import { ConversationOrigin } from './conversation-origin';
import type { ConversationSummary } from './conversation-summary';
import { orbitPartNameSchema } from './orbit-part-name-schema';

/**
 * Checks a {@link ConversationSummary}.
 */
export const conversationSummarySchema: ZodType<ConversationSummary> = z.object({
  id: conversationIdSchema,
  agent: orbitPartNameSchema,
  title: z.string(),
  origin: z.enum(ConversationOrigin),
  updatedAt: z.string(),
  isShortened: z.boolean(),
  isRunning: z.boolean(),
  model: z.string().optional(),
});
