import * as z from 'zod';
import type { ZodType } from 'zod';

import type { GmailMessageListDto } from './gmail-message-list-dto';

/**
 * Checks a {@link GmailMessageListDto}.
 */
export const gmailMessageListSchema: ZodType<GmailMessageListDto> = z.object({
  messages: z.array(z.object({ id: z.string().min(1), threadId: z.string().optional() })).optional(),
  nextPageToken: z.string().optional(),
});
