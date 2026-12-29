import * as z from 'zod';
import type { ZodType } from 'zod';

import { connectedAccountSchema } from './connected-account-schema';
import type { ConnectCalDavResult } from './connect-caldav-result';
import { SignInOutcome } from './sign-in-outcome';

/**
 * Checks a {@link ConnectCalDavResult}.
 */
export const connectCalDavResultSchema: ZodType<ConnectCalDavResult> = z.object({
  outcome: z.enum(SignInOutcome),
  account: z.union([connectedAccountSchema, z.undefined()]),
  message: z.string().max(1024),
  redirectedTo: z.string().max(2048).optional(),
});
