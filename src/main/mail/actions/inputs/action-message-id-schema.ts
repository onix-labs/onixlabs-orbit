import * as z from 'zod';
import type { ZodType } from 'zod';

/**
 * A message id as an agent gives it.
 */
export const actionMessageIdSchema: ZodType<string> = z
  .string()
  .min(1)
  .max(1024)
  .describe('The message id, as listed.');
