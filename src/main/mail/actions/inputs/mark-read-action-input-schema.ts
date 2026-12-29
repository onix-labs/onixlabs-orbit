import * as z from 'zod';
import type { ZodType } from 'zod';

import { actionAccountIdSchema } from './action-account-id-schema';
import { actionMessageIdSchema } from './action-message-id-schema';
import type { MarkReadActionInput } from './mark-read-action-input';

/**
 * Checks a {@link MarkReadActionInput}.
 */
export const markReadActionInputSchema: ZodType<MarkReadActionInput> = z.strictObject({
  accountId: actionAccountIdSchema,
  messageId: actionMessageIdSchema,
  isRead: z.boolean().default(true),
});
