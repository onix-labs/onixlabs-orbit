import * as z from 'zod';

/**
 * Checks a docked app's name.
 */
export const dockNameSchema: z.ZodString = z.string().trim().min(1).max(80);
