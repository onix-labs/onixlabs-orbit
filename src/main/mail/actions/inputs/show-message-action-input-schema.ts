import * as z from 'zod';
import type { ZodType } from 'zod';

import { actionAccountIdSchema } from './action-account-id-schema';
import { actionMessageIdSchema } from './action-message-id-schema';
import type { ShowMessageActionInput } from './show-message-action-input';

/**
 * Checks a {@link ShowMessageActionInput}.
 */
export const showMessageActionInputSchema: ZodType<ShowMessageActionInput> = z.strictObject({
  accountId: actionAccountIdSchema,
  messageId: actionMessageIdSchema,
  subject: z.string().max(1000).describe('The subject, as listed.'),
  from: z.string().max(320).describe('The sender’s address, as listed.'),
  receivedAt: z.iso.datetime({ offset: true }).describe('When it arrived, as listed.'),
});
