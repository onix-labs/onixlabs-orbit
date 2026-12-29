import * as z from 'zod';
import type { ZodType } from 'zod';

import { accountIdSchema } from '../../accounts/account-id-schema';
import { autoReplySchema } from './auto-reply-schema';
import type { SaveAutoReplyRequest } from './save-auto-reply-request';

/**
 * Checks a {@link SaveAutoReplyRequest}.
 */
export const saveAutoReplyRequestSchema: ZodType<SaveAutoReplyRequest> = z.strictObject({
  accountId: accountIdSchema,
  autoReply: autoReplySchema,
});
