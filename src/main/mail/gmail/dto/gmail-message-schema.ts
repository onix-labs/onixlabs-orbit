import * as z from 'zod';
import type { ZodType } from 'zod';

import type { GmailMessageDto } from './gmail-message-dto';
import { gmailPartSchema } from './gmail-part-schema';

/**
 * Checks a {@link GmailMessageDto}.
 */
export const gmailMessageSchema: ZodType<GmailMessageDto> = z.object({
  id: z.string().min(1),
  threadId: z.string().optional(),
  labelIds: z.array(z.string()).optional(),
  snippet: z.string().optional(),
  internalDate: z.string().optional(),
  payload: gmailPartSchema.optional(),
});
