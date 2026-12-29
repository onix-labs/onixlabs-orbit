import * as z from 'zod';
import type { ZodType } from 'zod';

import type { GmailDraftListDto } from './gmail-draft-list-dto';
import { gmailDraftSchema } from './gmail-draft-schema';

/**
 * Checks a {@link GmailDraftListDto}.
 */
export const gmailDraftListSchema: ZodType<GmailDraftListDto> = z.object({
  drafts: z.array(gmailDraftSchema).max(500).optional(),
  nextPageToken: z.string().optional(),
});
