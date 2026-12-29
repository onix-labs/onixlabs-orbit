import * as z from 'zod';
import type { ZodType } from 'zod';

import type { GmailDraftDto } from './gmail-draft-dto';

/**
 * Checks a {@link GmailDraftDto}.
 */
export const gmailDraftSchema: ZodType<GmailDraftDto> = z.object({
  id: z.string(),
  message: z.object({ id: z.string().min(1), threadId: z.string().optional() }),
});
