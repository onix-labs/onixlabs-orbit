import * as z from 'zod';
import type { ZodType } from 'zod';

import type { ConnectedAccount } from './connected-account';
import { connectedAccountSchema } from './connected-account-schema';

/**
 * Checks a list of {@link ConnectedAccount}s.
 */
export const connectedAccountsSchema: ZodType<ReadonlyArray<ConnectedAccount>> = z
  .array(connectedAccountSchema)
  .max(64);
