import * as z from 'zod';
import type { ZodType } from 'zod';

import { accountIdSchema } from '../../accounts/account-id-schema';
import { isEmailAddress } from '../is-email-address';
import type { BlockSenderRequest } from './block-sender-request';

/**
 * Checks a {@link BlockSenderRequest}.
 */
export const blockSenderRequestSchema: ZodType<BlockSenderRequest> = z.strictObject({
  accountId: accountIdSchema,
  address: z.string().refine(isEmailAddress, 'Not an email address.'),
});
