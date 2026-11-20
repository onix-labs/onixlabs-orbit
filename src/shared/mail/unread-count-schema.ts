import { z, type ZodType } from 'zod';

/**
 * Checks a count of unread messages.
 */
export const unreadCountSchema: ZodType<number> = z.int().nonnegative();
