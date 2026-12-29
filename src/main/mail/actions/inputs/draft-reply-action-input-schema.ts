import * as z from 'zod';
import type { ZodType } from 'zod';

import { actionAccountIdSchema } from './action-account-id-schema';
import { actionMessageIdSchema } from './action-message-id-schema';
import type { DraftReplyActionInput } from './draft-reply-action-input';

/**
 * Checks a {@link DraftReplyActionInput}.
 */
export const draftReplyActionInputSchema: ZodType<DraftReplyActionInput> = z.strictObject({
  accountId: actionAccountIdSchema,
  messageId: actionMessageIdSchema,
  body: z.string().min(1).max(100_000).describe('The reply, in plain text with basic markdown.'),
  replyAll: z.boolean().default(false),
});
