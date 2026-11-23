import { z, type ZodType } from 'zod';

import type { LoadOlderResult } from './load-older-result';

/**
 * Checks a {@link LoadOlderResult}.
 */
export const loadOlderResultSchema: ZodType<LoadOlderResult> = z.strictObject({ isAtEnd: z.boolean() });
