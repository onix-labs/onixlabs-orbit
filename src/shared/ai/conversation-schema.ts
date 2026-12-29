import * as z from 'zod';
import type { ZodType } from 'zod';

import { chatMessageSchema } from './chat-message-schema';
import type { Conversation } from './conversation';
import { conversationSummarySchema } from './conversation-summary-schema';

/**
 * Checks a {@link Conversation}.
 */
export const conversationSchema: ZodType<Conversation> = z.object({
  summary: conversationSummarySchema,
  messages: z.array(chatMessageSchema),
});
