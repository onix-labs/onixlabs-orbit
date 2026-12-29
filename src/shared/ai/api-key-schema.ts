import * as z from 'zod';
import type { ZodType } from 'zod';

/**
 * Checks an API key the user typed, or its absence (`undefined` keeps the key there is).
 */
export const apiKeySchema: ZodType<string | undefined> = z.union([z.string().trim().min(1).max(4096), z.undefined()]);
