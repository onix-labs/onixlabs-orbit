import { z, type ZodType } from 'zod';

import { accountIdSchema } from '../accounts/account-id-schema';
import type { MarkReadRequest } from './mark-read-request';
import { mailMessageIdSchema } from './mail-message-id-schema';

/**
 * Checks a {@link MarkReadRequest}.
 */
export const markReadRequestSchema: ZodType<MarkReadRequest> = z.strictObject({
  accountId: accountIdSchema,
  messageId: mailMessageIdSchema,
  isRead: z.boolean(),
});
