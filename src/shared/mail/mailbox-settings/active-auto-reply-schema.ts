import * as z from 'zod';
import type { ZodType } from 'zod';

import { accountIdSchema } from '../../accounts/account-id-schema';
import type { ActiveAutoReply } from './active-auto-reply';

/**
 * Checks an {@link ActiveAutoReply}.
 */
export const activeAutoReplySchema: ZodType<ActiveAutoReply> = z.strictObject({
  accountId: accountIdSchema,
  email: z.string().max(320),
  endsAt: z.iso.datetime({ offset: true }).optional(),
});
