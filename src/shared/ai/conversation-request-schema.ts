import * as z from 'zod';
import type { ZodType } from 'zod';

import { conversationIdSchema } from './conversation-id-schema';
import type { ConversationRequest } from './conversation-request';

/**
 * Checks a {@link ConversationRequest}.
 */
export const conversationRequestSchema: ZodType<ConversationRequest> = z.strictObject({
  conversationId: conversationIdSchema,
});
