import * as z from 'zod';
import type { ZodType } from 'zod';

import { conversationIdSchema } from './conversation-id-schema';
import type { SendMessageResult } from './send-message-result';

/**
 * Checks a {@link SendMessageResult}.
 */
export const sendMessageResultSchema: ZodType<SendMessageResult> = z.object({ conversationId: conversationIdSchema });
