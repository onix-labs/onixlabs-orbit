import * as z from 'zod';
import type { ZodType } from 'zod';

import type { AccountId } from '../accounts/account-id';
import { isAccountId } from '../accounts/is-account-id';

/**
 * Checks an account id in to-do messages.
 */
export const todoAccountIdSchema: ZodType<AccountId> = z.custom<AccountId>(isAccountId, {
  message: 'Not an account id.',
});
