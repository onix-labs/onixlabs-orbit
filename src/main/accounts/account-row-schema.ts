import * as z from 'zod';
import type { ZodType } from 'zod';

import type { AccountRow } from './account-row';

/**
 * Checks an {@link AccountRow}.
 */
export const accountRowSchema: ZodType<AccountRow> = z.object({
  id: z.string(),
  provider: z.string(),
  email: z.string(),
  displayName: z.string(),
  capabilities: z.string(),
  needsSignIn: z.number(),
});
