import * as z from 'zod';
import type { ZodType } from 'zod';

/**
 * Checks a folder name the user typed: trimmed, 1 to 120 characters, with no control characters
 * and no `/`, which Gmail reads as a level of nesting.
 */
export const mailFolderNameSchema: ZodType<string> = z
  .string()
  .trim()
  .min(1)
  .max(120)
  .refine(
    (name: string): boolean => !/[\u0000-\u001f\u007f/]/.test(name),
    'A folder name has no / or control characters.',
  );
