import * as z from 'zod';
import type { ZodType } from 'zod';

/**
 * Checks an out-of-office message: plain text, up to 8,000 characters, no control characters but
 * line breaks and tabs.
 */
export const autoReplyTextSchema: ZodType<string> = z
  .string()
  .max(8000)
  .refine(
    (text: string): boolean => !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(text),
    'No control characters.',
  );
