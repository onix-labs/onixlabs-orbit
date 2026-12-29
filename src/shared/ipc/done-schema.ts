import * as z from 'zod';
import type { ZodType } from 'zod';

/**
 * Checks the answer to a request that does something: whether it was done.
 */
export const doneSchema: ZodType<boolean> = z.boolean();
