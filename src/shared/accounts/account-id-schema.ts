import * as z from 'zod';
import type { ZodType } from 'zod';

import type { AccountId } from './account-id';
import { isAccountId } from './is-account-id';

/**
 * Checks an {@link AccountId}.
 */
export const accountIdSchema: ZodType<AccountId> = z.custom<AccountId>(isAccountId, { message: 'Not an account id.' });
