import * as z from 'zod';
import type { ZodType } from 'zod';

/**
 * Checks a connection's list of model names.
 */
export const modelNamesSchema: ZodType<ReadonlyArray<string>> = z.array(z.string().trim().min(1).max(200)).max(500);
