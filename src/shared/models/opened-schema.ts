import { z, type ZodType } from 'zod';

/**
 * Checks the answer to a request to open something: whether it was opened.
 */
export const openedSchema: ZodType<boolean> = z.boolean();
