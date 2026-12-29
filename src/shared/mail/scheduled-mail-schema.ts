import * as z from 'zod';
import type { ZodType } from 'zod';

import { accountIdSchema } from '../accounts/account-id-schema';
import type { ScheduledMail } from './scheduled-mail';
import { scheduledMailIdSchema } from './scheduled-mail-id-schema';

/**
 * Checks a {@link ScheduledMail}.
 */
export const scheduledMailSchema: ZodType<ScheduledMail> = z.strictObject({
  id: scheduledMailIdSchema,
  accountId: accountIdSchema,
  subject: z.string().max(4096),
  to: z.string().max(10_000),
  sendAt: z.iso.datetime({ offset: true }),
  isHeldByOrbit: z.boolean(),
});
