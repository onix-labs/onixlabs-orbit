import * as z from 'zod';
import type { ZodType } from 'zod';

import type { MailMessageSummary } from './mail-message-summary';
import { mailMessageSummarySchema } from './mail-message-summary-schema';

/**
 * Checks a list of {@link MailMessageSummary}s.
 */
export const mailMessageSummariesSchema: ZodType<ReadonlyArray<MailMessageSummary>> = z
  .array(mailMessageSummarySchema)
  .max(20_000);
