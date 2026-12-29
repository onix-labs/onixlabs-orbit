import * as z from 'zod';
import type { ZodType } from 'zod';

import type { SignInSettings } from './sign-in-settings';

/**
 * Checks a {@link SignInSettings}.
 */
export const signInSettingsSchema: ZodType<SignInSettings> = z.object({
  microsoftClientId: z.string().max(128),
  hasBuiltInMicrosoftClientId: z.boolean(),
  googleClientId: z.string().max(256),
  hasGoogleClientSecret: z.boolean(),
});
