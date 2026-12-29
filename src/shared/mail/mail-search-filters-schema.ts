import * as z from 'zod';
import type { ZodType } from 'zod';

import type { MailSearchFilters } from './mail-search-filters';

const day: z.ZodString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/**
 * Checks {@link MailSearchFilters}.
 */
export const mailSearchFiltersSchema: ZodType<MailSearchFilters> = z.strictObject({
  from: z.string().max(256).optional(),
  to: z.string().max(256).optional(),
  hasAttachment: z.boolean().optional(),
  isUnread: z.boolean().optional(),
  isFlagged: z.boolean().optional(),
  after: day.optional(),
  before: day.optional(),
});
