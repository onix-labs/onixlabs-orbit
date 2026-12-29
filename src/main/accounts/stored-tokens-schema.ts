import * as z from 'zod';
import type { ZodType } from 'zod';

import type { StoredTokens } from './stored-tokens';

/**
 * Checks {@link StoredTokens} read back from the secret store.
 */
export const storedTokensSchema: ZodType<StoredTokens> = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  expiresAt: z.number(),
  scope: z.string(),
});
