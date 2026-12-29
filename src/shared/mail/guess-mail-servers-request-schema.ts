import * as z from 'zod';
import type { ZodType } from 'zod';

import type { GuessMailServersRequest } from './guess-mail-servers-request';

/**
 * Checks a {@link GuessMailServersRequest}.
 */
export const guessMailServersRequestSchema: ZodType<GuessMailServersRequest> = z.strictObject({
  email: z
    .string()
    .trim()
    .min(3)
    .max(320)
    .regex(/^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/, 'Not an email address.'),
});
