import * as z from 'zod';
import type { ZodType } from 'zod';

import type { SignInWindowState } from './sign-in-window-state';

/**
 * Checks a {@link SignInWindowState}.
 */
export const signInWindowStateSchema: ZodType<SignInWindowState> = z.strictObject({
  url: z.string().max(8192),
  origin: z.string().max(2000),
  isSecure: z.boolean(),
  title: z.string().max(2000),
  isLoading: z.boolean(),
});
