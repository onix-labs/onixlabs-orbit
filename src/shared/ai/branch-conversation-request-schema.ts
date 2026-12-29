import * as z from 'zod';
import type { ZodType } from 'zod';

import type { BranchConversationRequest } from './branch-conversation-request';
import { conversationIdSchema } from './conversation-id-schema';
import { modelNameSchema } from './model-name-schema';

/**
 * Checks a {@link BranchConversationRequest}.
 */
export const branchConversationRequestSchema: ZodType<BranchConversationRequest> = z.strictObject({
  conversationId: conversationIdSchema,
  messageIndex: z.number().int().min(0).max(100000),
  text: z.string().trim().min(1).max(20000),
  model: modelNameSchema.optional(),
});
