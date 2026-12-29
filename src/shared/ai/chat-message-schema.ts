import * as z from 'zod';
import type { ZodType } from 'zod';

import { AiProviderKind } from './ai-provider-kind';
import { chatAttachmentSchema } from './chat-attachment-schema';
import { chatFileSchema } from './chat-file-schema';
import type { ChatMessage } from './chat-message';
import { ChatRole } from './chat-role';
import { chatToolCallSchema } from './chat-tool-call-schema';
import { chatToolResultSchema } from './chat-tool-result-schema';

/**
 * Checks a {@link ChatMessage}.
 */
export const chatMessageSchema: ZodType<ChatMessage> = z.object({
  role: z.enum(ChatRole),
  text: z.string(),
  toolCalls: z.array(chatToolCallSchema),
  toolResults: z.array(chatToolResultSchema),
  replay: z.union([z.object({ kind: z.enum(AiProviderKind), content: z.string() }), z.undefined()]),
  at: z.string(),
  incomplete: z.boolean().optional(),
  attachment: chatAttachmentSchema.optional(),
  files: z.array(chatFileSchema).optional(),
});
