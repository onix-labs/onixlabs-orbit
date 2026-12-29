import * as z from 'zod';
import type { ZodType } from 'zod';

/**
 * Checks text in a rule (a name, the words a subject contains, addresses): one line, up to 500
 * characters, no control characters.
 */
export const ruleTextSchema: ZodType<string> = z
  .string()
  .max(500)
  .refine((text: string): boolean => !/[\u0000-\u001f\u007f]/.test(text), 'No control characters.');
