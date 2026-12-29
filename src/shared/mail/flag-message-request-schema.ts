import * as z from 'zod';
import type { ZodType } from 'zod';

import { accountIdSchema } from '../accounts/account-id-schema';
import type { FlagMessageRequest } from './flag-message-request';
import { mailMessageIdSchema } from './mail-message-id-schema';

/**
 * Checks a {@link FlagMessageRequest}.
 */
export const flagMessageRequestSchema: ZodType<FlagMessageRequest> = z.strictObject({
  accountId: accountIdSchema,
  messageId: mailMessageIdSchema,
  isFlagged: z.boolean(),
});
