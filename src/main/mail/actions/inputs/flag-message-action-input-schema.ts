import * as z from 'zod';
import type { ZodType } from 'zod';

import { actionAccountIdSchema } from './action-account-id-schema';
import { actionMessageIdSchema } from './action-message-id-schema';
import type { FlagMessageActionInput } from './flag-message-action-input';

/**
 * Checks a {@link FlagMessageActionInput}.
 */
export const flagMessageActionInputSchema: ZodType<FlagMessageActionInput> = z.strictObject({
  accountId: actionAccountIdSchema,
  messageId: actionMessageIdSchema,
  isFlagged: z.boolean().default(true),
});
