import * as z from 'zod';
import type { ZodType } from 'zod';

import type { GmailFilterDto } from './gmail-filter-dto';

const labelIds: ZodType<ReadonlyArray<string>> = z.array(z.string().max(256)).max(100);

/**
 * Checks a {@link GmailFilterDto}.
 */
export const gmailFilterSchema: ZodType<GmailFilterDto> = z.object({
  id: z.string().max(1024).optional(),
  criteria: z
    .object({
      from: z.string().max(2048).optional(),
      to: z.string().max(2048).optional(),
      subject: z.string().max(2048).optional(),
      query: z.string().max(4096).optional(),
      negatedQuery: z.string().max(4096).optional(),
      hasAttachment: z.boolean().optional(),
      excludeChats: z.boolean().optional(),
      size: z.number().optional(),
      sizeComparison: z.string().max(32).optional(),
    })
    .optional(),
  action: z
    .object({
      addLabelIds: labelIds.optional(),
      removeLabelIds: labelIds.optional(),
      forward: z.string().max(512).optional(),
    })
    .optional(),
});
