import { bulkMailRequestSchema } from '@shared/mail/bulk-mail-request-schema';
import { mailFolderIdSchema } from '@shared/mail/mail-folder-id-schema';
import { mailMessageSummarySchema } from '@shared/mail/mail-message-summary-schema';
import * as z from 'zod';
import type { ZodType } from 'zod';

import type { QueuedBulk } from './queued-bulk';

/**
 * Checks a {@link QueuedBulk} read back from the outbox.
 */
export const queuedBulkSchema: ZodType<QueuedBulk> = z.object({
  request: bulkMailRequestSchema,
  before: z.array(z.object({ summary: mailMessageSummarySchema, folderIds: z.array(mailFolderIdSchema) })),
});
