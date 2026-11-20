import { z, type ZodType } from 'zod';

import { AccountProvider } from './account-provider';
import type { AddAccountRequest } from './add-account-request';

/**
 * Checks an {@link AddAccountRequest}. iCloud is not offered yet.
 */
export const addAccountRequestSchema: ZodType<AddAccountRequest> = z.strictObject({
  provider: z.enum([AccountProvider.Microsoft, AccountProvider.Google, AccountProvider.Pretend]),
});
