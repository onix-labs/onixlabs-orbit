import * as z from 'zod';
import type { ZodType } from 'zod';

import { mailServerSettingsSchema } from '../mail/mail-server-settings-schema';
import { accountIdSchema } from './account-id-schema';
import type { ConnectMailServerRequest } from './connect-mail-server-request';

/**
 * Checks a {@link ConnectMailServerRequest}.
 */
export const connectMailServerRequestSchema: ZodType<ConnectMailServerRequest> = z.strictObject({
  email: z
    .string()
    .trim()
    .min(3)
    .max(320)
    .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Not an email address.'),
  password: z.string().min(1).max(1024),
  settings: mailServerSettingsSchema.optional(),
  accountId: accountIdSchema.optional(),
});
