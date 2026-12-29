import * as z from 'zod';
import type { ZodType } from 'zod';

import { accountIdSchema } from './account-id-schema';
import type { AccountRequest } from './account-request';

/**
 * Checks an {@link AccountRequest}.
 */
export const accountRequestSchema: ZodType<AccountRequest> = z.strictObject({ accountId: accountIdSchema });
