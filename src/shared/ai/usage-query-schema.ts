import * as z from 'zod';
import type { ZodType } from 'zod';

import type { UsageQuery } from './usage-query';

/**
 * Checks a {@link UsageQuery}.
 */
export const usageQuerySchema: ZodType<UsageQuery> = z.strictObject({ days: z.number().int().min(1).max(366) });
