import * as z from 'zod';
import type { ZodType } from 'zod';

import { accountIdSchema } from '../accounts/account-id-schema';
import type { MailChange } from './mail-change';

/**
 * Checks a {@link MailChange}.
 */
export const mailChangeSchema: ZodType<MailChange> = z.object({
  accountId: accountIdSchema.optional(),
  unreadCount: z.int().nonnegative(),
  isOffline: z.boolean().optional(),
  waiting: z.int().nonnegative().optional(),
});
