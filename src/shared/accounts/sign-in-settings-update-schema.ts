import * as z from 'zod';
import type { ZodType } from 'zod';

import { googleClientIdPattern } from './google-client-id-pattern';
import { microsoftClientIdPattern } from './microsoft-client-id-pattern';
import type { SignInSettingsUpdate } from './sign-in-settings-update';

/**
 * Checks a {@link SignInSettingsUpdate}. An empty value clears a setting.
 */
export const signInSettingsUpdateSchema: ZodType<SignInSettingsUpdate> = z.strictObject({
  microsoftClientId: z
    .string()
    .trim()
    .refine((value: string): boolean => value === '' || microsoftClientIdPattern.test(value), 'Not a client id.')
    .optional(),
  googleClientId: z
    .string()
    .trim()
    .max(256)
    .refine((value: string): boolean => value === '' || googleClientIdPattern.test(value), 'Not a client id.')
    .optional(),
  googleClientSecret: z.string().trim().max(256).optional(),
});
