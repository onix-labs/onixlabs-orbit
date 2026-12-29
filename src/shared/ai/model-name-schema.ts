import * as z from 'zod';

/**
 * Checks a model's name as a service lists it.
 */
export const modelNameSchema: z.ZodString = z.string().trim().min(1).max(200);
