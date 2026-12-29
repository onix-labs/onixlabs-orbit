import * as z from 'zod';
import type { ZodType } from 'zod';

import { actionAccountIdSchema } from './action-account-id-schema';
import { actionMessageIdSchema } from './action-message-id-schema';
import type { MessageActionInput } from './message-action-input';

/**
 * Checks a {@link MessageActionInput}.
 */
export const messageActionInputSchema: ZodType<MessageActionInput> = z.strictObject({
  accountId: actionAccountIdSchema,
  messageId: actionMessageIdSchema,
});
