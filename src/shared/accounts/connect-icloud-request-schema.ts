import * as z from 'zod';
import type { ZodType } from 'zod';

import { accountIdSchema } from './account-id-schema';
import { appSpecificPasswordPattern } from './app-specific-password-pattern';
import type { ConnectICloudRequest } from './connect-icloud-request';

/**
 * Checks a {@link ConnectICloudRequest}. The password is normalised to Apple's lower-case,
 * dashed form (`abcd-efgh-ijkl-mnop`).
 */
export const connectICloudRequestSchema: ZodType<ConnectICloudRequest> = z.strictObject({
  email: z
    .string()
    .trim()
    .min(3)
    .max(320)
    .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Not an email address.'),
  password: z
    .string()
    .transform((value: string): string => value.replace(/\s+/g, ''))
    .refine((value: string): boolean => appSpecificPasswordPattern.test(value), 'Not an app-specific password.')
    .transform((value: string): string => {
      const letters: string = value.replace(/-/g, '').toLowerCase();
      return `${letters.slice(0, 4)}-${letters.slice(4, 8)}-${letters.slice(8, 12)}-${letters.slice(12, 16)}`;
    }),
  accountId: accountIdSchema.optional(),
});
