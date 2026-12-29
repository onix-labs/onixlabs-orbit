import * as z from 'zod';
import type { ZodType } from 'zod';

import type { MailAddress } from './mail-address';

/**
 * Checks a {@link MailAddress} as it arrives from a provider: the address is not checked further,
 * because real mail carries all sorts.
 */
export const mailAddressSchema: ZodType<MailAddress> = z.object({
  name: z.string().max(512),
  address: z.string().max(512),
});
