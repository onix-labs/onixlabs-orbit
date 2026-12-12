import { z, type ZodType } from 'zod';

/**
 * Checks the answer to a request to copy something: whether it was copied.
 */
export const copiedSchema: ZodType<boolean> = z.boolean();
