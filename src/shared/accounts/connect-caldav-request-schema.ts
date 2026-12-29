import * as z from 'zod';
import type { ZodType } from 'zod';

import { accountIdSchema } from './account-id-schema';
import type { ConnectCalDavRequest } from './connect-caldav-request';

/**
 * Checks a {@link ConnectCalDavRequest}. The server address is read in the main process
 * (`normalizeCalDavAddress`), which says what is wrong with it.
 */
export const connectCalDavRequestSchema: ZodType<ConnectCalDavRequest> = z.strictObject({
  email: z
    .string()
    .trim()
    .min(3)
    .max(320)
    .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Not an email address.'),
  password: z.string().min(1).max(1024),
  serverUrl: z.string().trim().max(2048).optional(),
  username: z.string().trim().max(320).optional(),
  allowsUnencrypted: z.boolean(),
  trustedOrigin: z.string().max(2048).optional(),
  accountId: accountIdSchema.optional(),
});
