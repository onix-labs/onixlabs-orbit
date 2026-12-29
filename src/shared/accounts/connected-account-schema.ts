import * as z from 'zod';
import type { ZodType } from 'zod';

import { AccountCapability } from './account-capability';
import { accountIdSchema } from './account-id-schema';
import { AccountProvider } from './account-provider';
import type { ConnectedAccount } from './connected-account';

/**
 * Checks a {@link ConnectedAccount}.
 */
export const connectedAccountSchema: ZodType<ConnectedAccount> = z.object({
  id: accountIdSchema,
  provider: z.enum(AccountProvider),
  email: z.string().max(320),
  displayName: z.string().max(256),
  capabilities: z.array(z.enum(AccountCapability)),
  needsSignIn: z.boolean(),
  needsNewPermission: z.boolean().optional(),
});
