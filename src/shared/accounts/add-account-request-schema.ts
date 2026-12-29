import * as z from 'zod';
import type { ZodType } from 'zod';

import { AccountProvider } from './account-provider';
import type { AddAccountRequest } from './add-account-request';

/**
 * Checks an {@link AddAccountRequest}. iCloud signs in with a password instead (`connectICloudContract`).
 */
export const addAccountRequestSchema: ZodType<AddAccountRequest> = z.strictObject({
  provider: z.enum([AccountProvider.Microsoft, AccountProvider.Google, AccountProvider.Pretend]),
});
