import * as z from 'zod';
import type { ZodType } from 'zod';

import { connectedAccountSchema } from './connected-account-schema';
import { SignInOutcome } from './sign-in-outcome';
import type { SignInResult } from './sign-in-result';

/**
 * Checks a {@link SignInResult}.
 */
export const signInResultSchema: ZodType<SignInResult> = z.object({
  outcome: z.enum(SignInOutcome),
  account: z.union([connectedAccountSchema, z.undefined()]),
  message: z.string().max(1024),
});
