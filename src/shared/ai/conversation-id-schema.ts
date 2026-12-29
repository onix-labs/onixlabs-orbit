import * as z from 'zod';
import type { ZodType } from 'zod';

import { isConversationId } from './is-conversation-id';
import type { ConversationId } from './conversation-id';

/**
 * Checks a {@link ConversationId}.
 */
export const conversationIdSchema: ZodType<ConversationId> = z.custom<ConversationId>(isConversationId, {
  message: 'Not a conversation with an agent id.',
});
