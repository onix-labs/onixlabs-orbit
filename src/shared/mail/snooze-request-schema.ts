import * as z from 'zod';
import type { ZodType } from 'zod';

import { accountIdSchema } from '../accounts/account-id-schema';
import { mailMessageIdSchema } from './mail-message-id-schema';
import type { SnoozeRequest } from './snooze-request';

/**
 * Checks a {@link SnoozeRequest}.
 */
export const snoozeRequestSchema: ZodType<SnoozeRequest> = z.strictObject({
  accountId: accountIdSchema,
  messageId: mailMessageIdSchema,
  until: z.iso.datetime({ offset: true }),
});
