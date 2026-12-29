import * as z from 'zod';
import type { ZodType } from 'zod';

import { accountIdSchema } from '../../accounts/account-id-schema';
import type { InvitationSender } from './invitation-sender';

/**
 * Checks an {@link InvitationSender}.
 */
export const invitationSenderSchema: ZodType<InvitationSender> = z.strictObject({
  accountId: accountIdSchema,
  email: z.string().max(320),
  name: z.string().max(200),
});
