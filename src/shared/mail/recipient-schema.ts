import * as z from 'zod';
import type { ZodType } from 'zod';

import { isEmailAddress } from './is-email-address';
import type { MailAddress } from './mail-address';

/**
 * Checks a {@link MailAddress} the user is sending to: the address must be a valid one.
 */
export const recipientSchema: ZodType<MailAddress> = z.strictObject({
  name: z.string().max(256),
  address: z.string().max(320).refine(isEmailAddress, 'Not an email address.'),
});
