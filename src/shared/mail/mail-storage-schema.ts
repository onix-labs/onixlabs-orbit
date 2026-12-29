import * as z from 'zod';
import type { ZodType } from 'zod';

import type { MailStorage } from './mail-storage';

/**
 * Checks a {@link MailStorage}.
 */
export const mailStorageSchema: ZodType<MailStorage> = z.strictObject({
  usedBytes: z.int().nonnegative(),
  limitMegabytes: z.int().min(50).max(50_000),
});
