import * as z from 'zod';
import type { ZodType } from 'zod';

import { isMailThreadId } from './is-mail-thread-id';
import type { MailThreadId } from './mail-thread-id';

/**
 * Checks a {@link MailThreadId}.
 */
export const mailThreadIdSchema: ZodType<MailThreadId> = z.custom<MailThreadId>(isMailThreadId, {
  message: 'Not a conversation id.',
});
