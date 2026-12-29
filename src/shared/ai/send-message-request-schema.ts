import * as z from 'zod';
import type { ZodType } from 'zod';

import { attachedItemSchema } from './attached-item-schema';
import { chatFileLimits } from './chat-file-limits';
import { conversationIdSchema } from './conversation-id-schema';
import { modelNameSchema } from './model-name-schema';
import { orbitPartNameSchema } from './orbit-part-name-schema';
import { questionFileSchema } from './question-file-schema';
import type { SendMessageRequest } from './send-message-request';

/**
 * Checks a {@link SendMessageRequest}.
 */
export const sendMessageRequestSchema: ZodType<SendMessageRequest> = z.strictObject({
  conversationId: z.union([conversationIdSchema, z.undefined()]),
  agent: orbitPartNameSchema,
  text: z.string().trim().min(1).max(20000),
  attached: attachedItemSchema.optional(),
  files: z.array(questionFileSchema).max(chatFileLimits.filesPerQuestion).optional(),
  model: modelNameSchema.optional(),
  isPrivate: z.boolean().optional(),
});
