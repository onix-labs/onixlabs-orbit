import * as z from 'zod';
import type { ZodType } from 'zod';

import { accountIdSchema } from '../accounts/account-id-schema';
import type { MailSignature } from './mail-signature';

/**
 * Checks a {@link MailSignature}: at most a few thousand characters of text.
 */
export const mailSignatureSchema: ZodType<MailSignature> = z.strictObject({
  accountId: accountIdSchema,
  text: z.string().max(4000),
  isOnReplies: z.boolean(),
});
