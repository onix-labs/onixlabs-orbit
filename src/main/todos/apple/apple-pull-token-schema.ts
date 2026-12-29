import * as z from 'zod';
import type { ZodType } from 'zod';

import type { ApplePullToken } from './apple-pull-token';

/**
 * Checks a stored {@link ApplePullToken}.
 */
export const applePullTokenSchema: ZodType<ApplePullToken> = z.strictObject({
  pulledAt: z.iso.datetime({ offset: true }),
  ids: z.array(z.string()),
  isEmptyUnconfirmed: z.boolean().optional(),
});
