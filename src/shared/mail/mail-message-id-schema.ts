import * as z from 'zod';
import type { ZodType } from 'zod';

import { isMailMessageId } from './is-mail-message-id';
import type { MailMessageId } from './mail-message-id';

/**
 * Checks a {@link MailMessageId}.
 */
export const mailMessageIdSchema: ZodType<MailMessageId> = z.custom<MailMessageId>(isMailMessageId, {
  message: 'Not a message id.',
});
