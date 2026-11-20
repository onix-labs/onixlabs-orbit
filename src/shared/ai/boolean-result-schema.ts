import { z, type ZodType } from 'zod';

/**
 * Checks an answer that is only yes or no.
 */
export const booleanResultSchema: ZodType<boolean> = z.boolean();
