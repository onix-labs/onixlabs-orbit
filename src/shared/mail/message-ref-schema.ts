import * as z from 'zod';
import type { ZodType } from 'zod';

import { accountIdSchema } from '../accounts/account-id-schema';
import { mailMessageIdSchema } from './mail-message-id-schema';
import type { MessageRef } from './message-ref';

/**
 * Checks a {@link MessageRef}.
 */
export const messageRefSchema: ZodType<MessageRef> = z.strictObject({
  accountId: accountIdSchema,
  messageId: mailMessageIdSchema,
});
