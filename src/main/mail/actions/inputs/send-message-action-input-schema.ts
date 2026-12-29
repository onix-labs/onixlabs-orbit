import * as z from 'zod';
import type { ZodType } from 'zod';

import { actionAccountIdSchema } from './action-account-id-schema';
import { actionMessageIdSchema } from './action-message-id-schema';
import type { SendMessageActionInput } from './send-message-action-input';

/**
 * Checks a {@link SendMessageActionInput}.
 */
export const sendMessageActionInputSchema: ZodType<SendMessageActionInput> = z.strictObject({
  accountId: actionAccountIdSchema,
  to: z.array(z.email()).min(1).max(100),
  cc: z.array(z.email()).max(100).default([]),
  subject: z
    .string()
    .max(998)
    .refine((subject: string): boolean => !/[\r\n]/.test(subject), 'A subject is one line.'),
  body: z.string().max(100_000).describe('Plain text with basic markdown.'),
  replyToMessageId: actionMessageIdSchema.optional().describe('The message this answers, when it is a reply.'),
  replyAll: z.boolean().default(false),
});
