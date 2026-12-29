import * as z from 'zod';
import type { ZodType } from 'zod';

import type { MailUnsubscribe } from './mail-unsubscribe';

/**
 * Checks a {@link MailUnsubscribe}: a `mailto:` and an `https:` address only.
 */
export const mailUnsubscribeSchema: ZodType<MailUnsubscribe> = z.strictObject({
  mailto: z
    .string()
    .max(2048)
    .regex(/^mailto:/i)
    .optional(),
  web: z
    .string()
    .max(2048)
    .regex(/^https:\/\//i)
    .optional(),
  isOneClick: z.boolean(),
});
