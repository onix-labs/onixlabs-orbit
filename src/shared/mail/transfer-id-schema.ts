import * as z from 'zod';
import type { ZodType } from 'zod';

/**
 * Checks the id a window gives an attachment it is fetching: letters, digits and dashes only.
 */
export const transferIdSchema: ZodType<string> = z.string().regex(/^[A-Za-z0-9-]{8,64}$/);
