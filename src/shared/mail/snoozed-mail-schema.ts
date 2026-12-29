import * as z from 'zod';
import type { ZodType } from 'zod';

import { accountIdSchema } from '../accounts/account-id-schema';
import { mailMessageIdSchema } from './mail-message-id-schema';
import type { SnoozedMail } from './snoozed-mail';

/**
 * Checks a {@link SnoozedMail}.
 */
export const snoozedMailSchema: ZodType<SnoozedMail> = z.strictObject({
  accountId: accountIdSchema,
  messageId: mailMessageIdSchema,
  subject: z.string().max(4096),
  from: z.string().max(1024),
  until: z.iso.datetime({ offset: true }),
});
