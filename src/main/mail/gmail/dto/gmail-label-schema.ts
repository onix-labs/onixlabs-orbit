import * as z from 'zod';
import type { ZodType } from 'zod';

import type { GmailLabelDto } from './gmail-label-dto';

/**
 * Checks a {@link GmailLabelDto}.
 */
export const gmailLabelSchema: ZodType<GmailLabelDto> = z.object({
  id: z.string().min(1),
  name: z.string(),
  type: z.string().optional(),
  messagesTotal: z.number().optional(),
  messagesUnread: z.number().optional(),
});
