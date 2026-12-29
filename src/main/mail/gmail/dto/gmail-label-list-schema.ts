import * as z from 'zod';
import type { ZodType } from 'zod';

import type { GmailLabelListDto } from './gmail-label-list-dto';
import { gmailLabelSchema } from './gmail-label-schema';

/**
 * Checks a {@link GmailLabelListDto}.
 */
export const gmailLabelListSchema: ZodType<GmailLabelListDto> = z.object({
  labels: z.array(gmailLabelSchema).optional(),
});
